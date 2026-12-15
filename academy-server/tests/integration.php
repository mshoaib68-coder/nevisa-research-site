<?php
// Isolated test data only; run with PHP PDO_SQLite installed.
declare(strict_types=1);
$base='http://127.0.0.1:8765/academy.php';
function req($url,$fields=null,$cookie=''){ $opts=['http'=>['method'=>$fields===null?'GET':'POST','ignore_errors'=>true,'follow_location'=>0,'header'=>"Cookie: $cookie\r\n".($fields===null?'':"Content-Type: application/x-www-form-urlencoded\r\n"),'content'=>$fields===null?'':http_build_query($fields)]];$body=file_get_contents($url,false,stream_context_create($opts));$status=(int)explode(' ',$http_response_header[0])[1];foreach($http_response_header as $h)if(preg_match('/^Set-Cookie: (nevisa_academy=[^;]+)/i',$h,$m))$cookie=$m[1];return [$status,$body,$cookie];}
function check($x,$msg){if(!$x)throw new Exception($msg);}
function token($s){preg_match('/name="csrf" value="([^"]+)"/',$s,$m);return $m[1]??'';}
$d=json_decode(file_get_contents(__DIR__.'/../private/curriculum.json'),true,512,JSON_THROW_ON_ERROR);
[$s,$b,$c]=req($base);check($s===200&&!str_contains($b,'چهار مرتبه فهم'),'guest content leak');
[$s,$b,$c]=req($base,['csrf'=>token($b),'action'=>'register','first_name'=>'آزمون','last_name'=>'نمونه','username'=>'testuser','password'=>'only-test-password-123'],$c);check($s===303,'register');
[$s,$b,$c]=req($base,null,$c);check($s===200&&str_contains($b,'چهار مرتبه فهم')&&!str_contains($b,htmlspecialchars($d['lessons'][0]['questions'][0]['prompt'],ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8')),'lesson/quiz separation');$t=token($b);
[$s]=req($base.'?lesson=1',null,$c);check($s===403,'future lesson access');
[$s]=req($base.'?quiz=1',null,$c);check($s===403,'quiz before read');
[$s]=req($base,['csrf'=>'wrong','action'=>'read'],$c);check($s===403,'csrf');
[$s]=req($base,['csrf'=>$t,'action'=>'read'],$c);check($s===303,'read');
[$s,$b]=req($base.'?quiz=1',null,$c);check($s===200&&str_contains($b,htmlspecialchars($d['lessons'][0]['questions'][0]['prompt'],ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8'))&&!str_contains($b,htmlspecialchars($d['lessons'][0]['questions'][0]['feedback'],ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8')),'answer leak');
[$s]=req($base,['csrf'=>$t,'action'=>'quiz','answers'=>[0,0,0,1,0]],$c);check($s===303,'failed quiz submit');
[$s]=req($base.'?lesson=1',null,$c);check($s===403,'failed quiz unlock');
[$s]=req($base,['csrf'=>$t,'action'=>'quiz','answers'=>[1,2,3,0,1]],$c);check($s===303,'pass quiz submit');
[$s,$b]=req($base.'?lesson=1',null,$c);check($s===200&&str_contains($b,htmlspecialchars(substr($d['lessons'][1]['body'][0],3),ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8')),'pass unlock');
[$s,$b,$c]=req($base,null,$c);check(str_contains($b,'50 امتیاز'),'score');
[$s]=req($base,['csrf'=>$t,'action'=>'logout'],$c);check($s===303,'logout');
[$s,$b,$c]=req($base);[$s,$b,$c]=req($base,['csrf'=>token($b),'action'=>'register','first_name'=>'آزمون','last_name'=>'دوم','username'=>'testother','password'=>'only-test-password-456'],$c);check($s===303,'second registration');[$s]=req($base.'?lesson=1',null,$c);check($s===403,'account isolation');
echo "Sequential academy integration passed\n";



// Walk all 15 stages in a separate account and verify the server enforces every prerequisite.

[$s]=req($base.'?lesson=14',null,$c);check($s===403,'final exam locked for second account');
foreach($d['lessons'] as $i=>$l){
 [$s,$b,$c]=req($base.'?lesson='.$i,null,$c);check($s===200,'current lesson '.$i);$t=token($b);check(!str_contains($b,$l['questions'][0]['prompt']),'quiz must not appear in lesson '.$i);
 if($i<14){[$s]=req($base.'?lesson='.($i+1),null,$c);check($s===403,'future lesson locked '.$i);}
 [$s]=req($base.'?lesson='.$i.'&quiz=1',null,$c);check($s===403,'quiz locked before reading '.$i);
 [$s]=req($base.'?lesson='.$i,['csrf'=>$t,'action'=>'read'],$c);check($s===303,'read '.$i);
 [$s,$b,$c]=req($base.'?lesson='.$i.'&quiz=1',null,$c);check($s===200&&str_contains($b,$l['questions'][0]['prompt']),'quiz stage '.$i);
 $a=array_column($l['questions'],'correct');
 foreach($l['questions'] as $item){check(!str_contains($b,htmlspecialchars($item['feedback'],ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8')),'feedback exposed before submission');}
 if($i===14){
  $nine=$a;for($j=0;$j<3;$j++)$nine[$j]=($nine[$j]+1)%4;
  [$s]=req($base.'?lesson=14',['csrf'=>$t,'action'=>'quiz','answers'=>$nine],$c);check($s===303,'final 9/12 submission');
  [$s,$b]=req($base.'?lesson=14&result=1',null,$c);check($s===200&&str_contains($b,'9 از 12 پاسخ درست')&&!str_contains($b,'دوره را با موفقیت به پایان رساندید'),'final 75 percent fail');
  $ten=$a;for($j=0;$j<2;$j++)$ten[$j]=($ten[$j]+1)%4;
  [$s]=req($base.'?lesson=14',['csrf'=>$t,'action'=>'quiz','answers'=>$ten],$c);check($s===303,'final 10/12 submission');
  [$s,$b]=req($base.'?lesson=14&result=1',null,$c);check($s===200&&str_contains($b,'10 از 12 پاسخ درست')&&str_contains($b,'دوره را با موفقیت به پایان رساندید'),'final 83 percent pass');
  echo "Final assessment threshold: 9/12 fails, 10/12 passes.\n";
 }
 [$s]=req($base.'?lesson='.$i,['csrf'=>$t,'action'=>'quiz','answers'=>$a],$c);check($s===303,'pass stage '.$i);
}
[$s,$b,$c]=req($base.'?lesson=14&result=1',null,$c);check($s===200&&str_contains($b,'820 امتیاز')&&str_contains($b,'دوره را با موفقیت به پایان رساندید'),'completion score');
[$s]=req($base,['csrf'=>token($b),'action'=>'logout'],$c);check($s===303,'logout after completion');
[$s,$b,$c]=req($base);[$s,$b,$c]=req($base,['csrf'=>token($b),'action'=>'login','username'=>'testother','password'=>'only-test-password-456'],$c);check($s===303,'login');
[$s,$b]=req($base.'?lesson=14',null,$c);check($s===200&&str_contains($b,'820 امتیاز'),'persistent final access and score');
echo "All 15 stages, prerequisite locks, completion and persistent login passed.\n";

// Account settings and recovery: separate current session, no external email/SMS.
[$s,$b,$c]=req($base.'?view=report',null,$c);check($s===200&&str_contains($b,'کارنامه آموزشی')&&str_contains($b,'820'),'report');
[$s,$b,$c]=req($base.'?view=settings',null,$c);$t=token($b);check($s===200&&str_contains($b,'کد بازیابی حساب'),'settings');
[$s]=req($base.'?view=settings',['csrf'=>$t,'action'=>'recovery-code','current_password'=>'wrong'],$c);check($s===200,'bad password denied');
[$s]=req($base.'?view=settings',['csrf'=>$t,'action'=>'recovery-code','current_password'=>'only-test-password-456'],$c);check($s===303,'recovery generation');
[$s,$b]=req($base.'?view=settings',null,$c);preg_match('/<code class="secret">([a-f0-9]{32})<\/code>/',$b,$m);$code=$m[1]??'';check(strlen($code)===32,'recovery code shown');
[$s,$b]=req($base.'?view=settings',null,$c);check(!str_contains($b,$code),'one-time display');
[$s,$b]=req($base.'?view=settings',null,$c);$t=token($b);
[$s]=req($base.'?view=settings',['csrf'=>$t,'action'=>'edit-profile','first_name'=>'نمونه','last_name'=>'جدید','current_password'=>'only-test-password-456'],$c);check($s===303,'edit profile');
[$s,$b]=req($base.'?view=profile',null,$c);check(str_contains($b,'نمونه جدید'),'profile persisted');
$oldCookie=$c;[$s,$b,$guest]=req($base.'?view=recover');$gt=token($b);
[$s]=req($base.'?view=recover',['csrf'=>$gt,'action'=>'recover','username'=>'testother','recovery_code'=>$code,'new_password'=>'recovered-password-789'],$guest);check($s===303,'recover password');
[$s]=req($base.'?lesson=14',null,$oldCookie);check($s===303,'old session revoked');
[$s,$b,$guest]=req($base.'?view=recover',null,$guest);[$s]=req($base.'?view=recover',['csrf'=>token($b),'action'=>'recover','username'=>'testother','recovery_code'=>$code,'new_password'=>'another-password-999'],$guest);check($s===200,'recovery reuse rejected');
[$s,$b,$guest]=req($base,null,$guest);[$s,$b,$guest]=req($base,['csrf'=>token($b),'action'=>'login','username'=>'testother','password'=>'recovered-password-789'],$guest);check($s===303,'new password login');
[$s,$b]=req($base.'?view=report',null,$guest);check(str_contains($b,'820'),'score survives password recovery');
[$s,$b]=req($base.'?view=settings',null,$guest);[$s]=req($base.'?view=settings',['csrf'=>token($b),'action'=>'delete-account','current_password'=>'recovered-password-789','confirm_delete'=>'yes'],$guest);check($s===303,'delete account');
[$s,$b]=req($base,null,$guest);check(!str_contains($b,'820 امتیاز'),'deleted account signed out');
echo "Account profile, report, recovery single-use, session revocation and deletion passed.\n";

// Explicit pass threshold: four of five passes, three of five does not. Final needs ten of twelve.
[$s,$b,$c]=req($base);[$s,$b,$c]=req($base,['csrf'=>token($b),'action'=>'register','first_name'=>'مرز','last_name'=>'قبولی','username'=>'thresholdtest','password'=>'threshold-password-123'],$c);check($s===303,'threshold account');
[$s,$b,$c]=req($base,null,$c);$t=token($b);[$s]=req($base,['csrf'=>$t,'action'=>'read'],$c);check($s===303,'threshold reading');
[$s]=req($base,['csrf'=>$t,'action'=>'quiz','answers'=>[1,2,3,1,0]],$c);check($s===303,'60 percent submission');[$s]=req($base.'?lesson=1',null,$c);check($s===403,'60 percent remains locked');
[$s]=req($base,['csrf'=>$t,'action'=>'quiz','answers'=>[1,2,3,0,0]],$c);check($s===303,'80 percent submission');[$s,$b]=req($base.'?lesson=1',null,$c);check($s===200&&str_contains($b,'40 امتیاز'),'80 percent unlock');
[$s]=req($base,['csrf'=>$t,'action'=>'quiz','answers'=>[0,0,0,1,0]],$c);check($s===303,'failed retake');[$s,$b]=req($base.'?lesson=1',null,$c);check($s===200&&str_contains($b,'40 امتیاز'),'best score and unlock preserved');
echo "Exact lesson passing threshold and retake invariants passed.\n";
