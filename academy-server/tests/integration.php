<?php
// Isolated test data only; run with PHP PDO_SQLite installed.
declare(strict_types=1);
$base='http://127.0.0.1:8765/academy.php';
function req($url,$fields=null,$cookie=''){ $opts=['http'=>['method'=>$fields===null?'GET':'POST','ignore_errors'=>true,'follow_location'=>0,'header'=>"Cookie: $cookie\r\n".($fields===null?'':"Content-Type: application/x-www-form-urlencoded\r\n"),'content'=>$fields===null?'':http_build_query($fields)]];$body=file_get_contents($url,false,stream_context_create($opts));$status=(int)explode(' ',$http_response_header[0])[1];foreach($http_response_header as $h)if(preg_match('/^Set-Cookie: (nevisa_academy=[^;]+)/i',$h,$m))$cookie=$m[1];return [$status,$body,$cookie];}
function check($x,$msg){if(!$x)throw new Exception($msg);}
function token($s){preg_match('/name="csrf" value="([^"]+)"/',$s,$m);return $m[1]??'';}
[$s,$b,$c]=req($base);check($s===200&&!str_contains($b,'چهار مرتبه فهم'),'guest content leak');
[$s,$b,$c]=req($base,['csrf'=>token($b),'action'=>'register','first_name'=>'آزمون','last_name'=>'نمونه','username'=>'testuser','password'=>'only-test-password-123'],$c);check($s===303,'register');
[$s,$b,$c]=req($base,null,$c);check($s===200&&str_contains($b,'چهار مرتبه فهم')&&!str_contains($b,'شناخت نمونه‌های یک مفهوم به کدام'),'lesson/quiz separation');$t=token($b);
[$s]=req($base.'?lesson=1',null,$c);check($s===403,'future lesson access');
[$s]=req($base.'?quiz=1',null,$c);check($s===403,'quiz before read');
[$s]=req($base,['csrf'=>'wrong','action'=>'read'],$c);check($s===403,'csrf');
[$s]=req($base,['csrf'=>$t,'action'=>'read'],$c);check($s===303,'read');
[$s,$b]=req($base.'?quiz=1',null,$c);check($s===200&&str_contains($b,'شناخت نمونه‌های یک مفهوم به کدام')&&!str_contains($b,'تفسیر ناظر به شناخت مصداق و نمونه است.'),'answer leak');
[$s]=req($base,['csrf'=>$t,'action'=>'quiz','answers'=>[0,0,0,1,0]],$c);check($s===303,'failed quiz submit');
[$s]=req($base.'?lesson=1',null,$c);check($s===403,'failed quiz unlock');
[$s]=req($base,['csrf'=>$t,'action'=>'quiz','answers'=>[1,2,3,0,1]],$c);check($s===303,'pass quiz submit');
[$s,$b]=req($base.'?lesson=1',null,$c);check($s===200&&str_contains($b,'بحران و از دست رفتن معیارها'),'pass unlock');
[$s,$b,$c]=req($base,null,$c);check(str_contains($b,'50 امتیاز'),'score');
[$s]=req($base,['csrf'=>$t,'action'=>'logout'],$c);check($s===303,'logout');
[$s,$b,$c]=req($base);[$s,$b,$c]=req($base,['csrf'=>token($b),'action'=>'register','first_name'=>'آزمون','last_name'=>'دوم','username'=>'testother','password'=>'only-test-password-456'],$c);check($s===303,'second registration');[$s]=req($base.'?lesson=1',null,$c);check($s===403,'account isolation');
echo "Sequential academy integration passed\n";


// Walk all 15 stages in a separate account and verify the server enforces every prerequisite.
$d=json_decode(file_get_contents(__DIR__.'/../private/curriculum.json'),true,512,JSON_THROW_ON_ERROR);
[$s]=req($base.'?lesson=14',null,$c);check($s===403,'final exam locked for second account');
foreach($d['lessons'] as $i=>$l){
 [$s,$b,$c]=req($base.'?lesson='.$i,null,$c);check($s===200,'current lesson '.$i);$t=token($b);check(!str_contains($b,$l['questions'][0]['prompt']),'quiz must not appear in lesson '.$i);
 if($i<14){[$s]=req($base.'?lesson='.($i+1),null,$c);check($s===403,'future lesson locked '.$i);}
 [$s]=req($base.'?lesson='.$i.'&quiz=1',null,$c);check($s===403,'quiz locked before reading '.$i);
 [$s]=req($base.'?lesson='.$i,['csrf'=>$t,'action'=>'read'],$c);check($s===303,'read '.$i);
 [$s,$b,$c]=req($base.'?lesson='.$i.'&quiz=1',null,$c);check($s===200&&str_contains($b,$l['questions'][0]['prompt']),'quiz stage '.$i);
 $a=array_column($l['questions'],'correct');[$s]=req($base.'?lesson='.$i,['csrf'=>$t,'action'=>'quiz','answers'=>$a],$c);check($s===303,'pass stage '.$i);
}
[$s,$b,$c]=req($base.'?lesson=14&result=1',null,$c);check($s===200&&str_contains($b,'820 امتیاز')&&str_contains($b,'دوره را با موفقیت به پایان رساندید'),'completion score');
[$s]=req($base,['csrf'=>token($b),'action'=>'logout'],$c);check($s===303,'logout after completion');
[$s,$b,$c]=req($base);[$s,$b,$c]=req($base,['csrf'=>token($b),'action'=>'login','username'=>'testother','password'=>'only-test-password-456'],$c);check($s===303,'login');
[$s,$b]=req($base.'?lesson=14',null,$c);check($s===200&&str_contains($b,'820 امتیاز'),'persistent final access and score');
echo "All 15 stages, prerequisite locks, completion and persistent login passed.\n";
