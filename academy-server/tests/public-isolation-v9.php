<?php
declare(strict_types=1);
$base='http://127.0.0.1:8765/academy.php';
function req($url,$fields=null,$cookie=''){
 $opts=['http'=>['method'=>$fields===null?'GET':'POST','ignore_errors'=>true,'follow_location'=>0,'header'=>"Cookie: $cookie\r\n".($fields===null?'':"Content-Type: application/x-www-form-urlencoded\r\n"),'content'=>$fields===null?'':http_build_query($fields)]];
 $body=file_get_contents($url,false,stream_context_create($opts));$status=(int)explode(' ',$http_response_header[0])[1];foreach($http_response_header as $h)if(preg_match('/^Set-Cookie: (nevisa_academy_public=[^;]+)/i',$h,$m))$cookie=$m[1];return [$status,$body,$cookie];
}
function check($ok,$msg){if(!$ok)throw new Exception($msg);}
function token($s){preg_match('/name="csrf" value="([^"]+)"/',$s,$m);return $m[1]??'';}
$dir=getenv('NEVISA_ACADEMY_PRIVATE_DIR');
[$s]=req($base);check($s===503,'public mode denied without private config');
file_put_contents($dir.'/public-access.json',json_encode(['mode'=>'public-v1','admin_hash'=>password_hash('isolated-admin-test-123',PASSWORD_DEFAULT)]));chmod($dir.'/public-access.json',0600);
file_put_contents($dir.'/preview-access.json','{}');chmod($dir.'/preview-access.json',0600);
[$s]=req($base);check($s===503,'preview directory rejected in public mode');
unlink($dir.'/preview-access.json');
[$s,$b,$c]=req($base);check($s===200&&!str_contains($b,'نسخه مخصوص ارزیابی مدیر'),'public registration page');
$fields=['csrf'=>token($b),'action'=>'register','first_name'=>'آزمون','last_name'=>'نمونه','username'=>'member_test','password'=>'test-password-only-123','phone'=>'invalid'];
[$s,$b,$c]=req($base,$fields,$c);check($s===200&&str_contains($b,'شماره همراه معتبر'),'bad phone rejected');
$fields['phone']='۰۹۱۲۰۰۰۰۰۰۰';$fields['notify_optin']='yes';
[$s,$b,$c]=req($base,$fields,$c);check($s===303,'new registration');
[$s,$b,$c]=req($base.'?view=settings',null,$c);check($s===200&&str_contains($b,'09120000000'),'phone stored');
[$s,$b,$c]=req($base.'?view=admin',null,$c);check($s===200&&!str_contains($b,'09120000000'),'student cannot see member list');
[$s]=req($base.'?view=admin',['csrf'=>token($b),'action'=>'admin-export'],$c);check($s===403,'student export denied');
[$s,$b,$a]=req($base.'?view=admin');[$s,$b,$a]=req($base.'?view=admin',['csrf'=>token($b),'action'=>'admin-login','admin_password'=>'wrong'],$a);check($s===200&&!str_contains($b,'09120000000'),'wrong admin password');
[$s,$b,$a]=req($base.'?view=admin',['csrf'=>token($b),'action'=>'admin-login','admin_password'=>'isolated-admin-test-123'],$a);check($s===303,'admin login');
[$s,$b,$a]=req($base.'?view=admin',null,$a);check($s===200&&str_contains($b,'09120000000')&&str_contains($b,'legacy_test'),'admin lists new and old users');
[$s,$b]=req($base.'?view=admin',['csrf'=>token($b),'action'=>'admin-export'],$a);check($s===200&&str_contains($b,'09120000000')&&!str_contains($b,'password_hash'),'safe csv');
[$s,$b,$c]=req($base.'?view=settings',null,$c);
[$s,$b,$c]=req($base.'?view=settings',['csrf'=>token($b),'action'=>'edit-contact','phone'=>'+989120000001','current_password'=>'test-password-only-123'],$c);check($s===303,'change phone and opt out');
$db=new PDO('sqlite:'.getenv('NEVISA_ACADEMY_PRIVATE_DIR').'/academy.sqlite');
$r=$db->query("SELECT phone,notify_optin FROM users WHERE username='member_test'")->fetch(PDO::FETCH_ASSOC);
check($r['phone']==='09120000001'&&(int)$r['notify_optin']===0,'optout persisted');
check((int)$db->query('SELECT COUNT(*) FROM progress WHERE user_id=1')->fetchColumn()===1,'legacy progress preserved');
echo "Member registration, migration, privacy, admin access, CSV and opt-out passed.\n";
