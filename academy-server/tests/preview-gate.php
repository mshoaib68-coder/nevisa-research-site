<?php
declare(strict_types=1);
// Test-only HTTP gate. The token is generated in a temporary directory by the installer.
$base='http://127.0.0.1:8766/academy.php';
$dir=$argv[1];$token=$argv[2];
function ask(string $url,?string $credential=null):array{
 $headers=$credential===null?[]:['Authorization: Basic '.base64_encode($credential)];
 $body=file_get_contents($url,false,stream_context_create(['http'=>['ignore_errors'=>true,'follow_location'=>0,'header'=>$headers]]));
 return [(int)explode(' ',$http_response_header[0])[1],$body,$http_response_header];
}
function check(bool $ok,string $message):void{if(!$ok)throw new RuntimeException($message);}
[$code,$body]=ask($base);check($code===401&&!str_contains($body,'عضویت رایگان'),'anonymous gate');check(!file_exists($dir.'/academy.sqlite'),'anonymous creates no database');
[$code]=ask($base,'nevisa-preview:'.str_repeat('0',64));check($code===401,'invalid preview credential');check(!file_exists($dir.'/academy.sqlite'),'wrong credential creates no database');
[$code,$body,$headers]=ask($base,'nevisa-preview:'.$token);check($code===200&&str_contains($body,'عضویت رایگان'),'owner credential');check((bool)preg_grep('/^X-Robots-Tag:.*noindex/i',$headers),'noindex');check(file_exists($dir.'/academy.sqlite'),'authorized database');
[$code,$body]=ask($base.'?lesson=1','nevisa-preview:'.$token);check($code===200&&!str_contains($body,'بحران و از دست رفتن معیارها'),'learner login still required');
echo "Owner preview gate, no anonymous storage, noindex and independent learner authentication passed.\n";
