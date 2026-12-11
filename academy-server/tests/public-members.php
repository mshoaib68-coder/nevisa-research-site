<?php
declare(strict_types=1);
$base='http://127.0.0.1:8765/academy.php';
function req($url,$fields=null,$cookie=''){
 $opts=['http'=>['method'=>$fields===null?'GET':'POST','ignore_errors'=>true,'follow_location'=>0,'header'=>"Cookie: $cookie\r\n".($fields===null?'':"Content-Type: application/x-www-form-urlencoded\r\n"),'content'=>$fields===null?'':http_build_query($fields)]];
 $body=file_get_contents($url,false,stream_context_create($opts));$status=(int)explode(' ',$http_response_header[0])[1];foreach($http_response_header as $h)if(preg_match('/^Set-Cookie: (nevisa_academy_(?:public|admin)=[^;]+)/i',$h,$m))$cookie=$m[1];return [$status,$body,$cookie];
}
function check($ok,$msg){if(!$ok)throw new Exception($msg);}
function token($s){preg_match('/name="csrf" value="([^"]+)"/',$s,$m);return $m[1]??'';}
[$s,$b,$c]=req($base);check($s===200,'registration page');
$fields=['csrf'=>token($b),'action'=>'register','first_name'=>'آزمون','last_name'=>'نمونه','username'=>'member_test','password'=>'test-password-only-123','phone'=>'invalid'];
[$s,$b,$c]=req($base,$fields,$c);check($s===200&&str_contains($b,'شماره همراه معتبر'),'bad phone rejected');
$fields['phone']='۰۹۱۲۰۰۰۰۰۰۰';$fields['notify_optin']='yes';
[$s,$b,$c]=req($base,$fields,$c);check($s===303,'new registration');
[$s,$b,$c]=req($base.'?view=settings',null,$c);check($s===200&&str_contains($b,'09120000000'),'phone stored');
[$s,$b,$denied]=req($base.'?view=admin',null,$c);check($s===200&&!str_contains($b,'09120000000'),'student cannot see member list');
[$s]=req($base.'?view=admin',['csrf'=>token($b),'action'=>'admin-export'],$denied);check($s===403,'student export denied');
[$s,$b,$a]=req($base.'?view=admin');[$s,$b,$a]=req($base.'?view=admin',['csrf'=>token($b),'action'=>'admin-login','admin_password'=>'wrong'],$a);check($s===200&&!str_contains($b,'09120000000'),'wrong admin password');
[$s,$b,$a]=req($base.'?view=admin',['csrf'=>token($b),'action'=>'admin-login','admin_password'=>str_repeat('a',64)],$a);check($s===303,'admin login');
[$s,$b,$a]=req($base.'?view=admin',null,$a);check($s===200&&str_contains($b,'09120000000')&&str_contains($b,'legacy_test'),'admin lists new and old users');
[$s,$b]=req($base.'?view=admin',['csrf'=>token($b),'action'=>'admin-export'],$a);check($s===200&&str_contains($b,'09120000000')&&!str_contains($b,'password_hash'),'safe csv');
[$s,$b,$c]=req($base.'?view=settings',null,$c);
[$s,$b,$c]=req($base.'?view=settings',['csrf'=>token($b),'action'=>'edit-contact','phone'=>'+989120000001','current_password'=>'test-password-only-123'],$c);check($s===303,'change phone and opt out');
$db=new PDO('sqlite:'.getenv('NEVISA_ACADEMY_PRIVATE_DIR').'/academy.sqlite');
$r=$db->query("SELECT phone,notify_optin FROM users WHERE username='member_test'")->fetch(PDO::FETCH_ASSOC);
check($r['phone']==='09120000001'&&(int)$r['notify_optin']===0,'optout persisted');
check((int)$db->query('SELECT COUNT(*) FROM progress WHERE user_id=1')->fetchColumn()===1,'legacy progress preserved');
echo "Member registration, migration, privacy, admin access, CSV and opt-out passed.\n";
