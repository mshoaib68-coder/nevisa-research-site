<?php
declare(strict_types=1);
// CLI only. No account DB created; no secrets in arguments or logs other than the one-time local output.
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
function stop(string $message):never{fwrite(STDERR,$message.PHP_EOL);exit(1);}
if($argc!==4)stop('Usage: php prepare-preview.php /absolute/private-directory /absolute/document-root /path/to/curriculum.json');
if(PHP_VERSION_ID<80200||!extension_loaded('pdo_sqlite')||!extension_loaded('session'))stop('PHP 8.2+ with PDO_SQLite and session is required.');
[$script,$target,$web,$source]=$argv;
$root=realpath($web);$parent=realpath(dirname($target));$source=realpath($source);
if(!$root||!$parent||!$source||$target[0]!=='/'||!is_file($source))stop('Existing web root, private parent and curriculum source required.');
$leaf=basename($target);if(!preg_match('/^[a-zA-Z0-9_-]+$/D',$leaf))stop('Use a simple new private directory name.');
$dir=$parent.DIRECTORY_SEPARATOR.$leaf;
if($dir===$root||str_starts_with($dir,$root.DIRECTORY_SEPARATOR)||str_starts_with($root,$dir.DIRECTORY_SEPARATOR))stop('Private directory must be separate from the document root.');
if(file_exists($dir)||is_link($dir))stop('Refusing to overwrite any existing directory.');
if(str_starts_with($source,$root.DIRECTORY_SEPARATOR))stop('Move source curriculum out of web root first.');
try{$raw=file_get_contents($source);$d=json_decode($raw,true,512,JSON_THROW_ON_ERROR);if(count($d['lessons']??[])!==15||!is_int($d['version']??null))stop('Invalid curriculum.');}catch(Throwable $e){stop('Invalid curriculum.');}
umask(0077);if(!mkdir($dir,0700))stop('Cannot create private directory.');
try{
 $token=bin2hex(random_bytes(32));
 if(file_put_contents($dir.'/curriculum.json',$raw,LOCK_EX)!==strlen($raw))throw new RuntimeException();
 if(!chmod($dir.'/curriculum.json',0600))throw new RuntimeException();
 $json=json_encode(['mode'=>'owner-preview','token_sha256'=>hash('sha256',$token)],JSON_THROW_ON_ERROR);
 if(file_put_contents($dir.'/preview-access.json',$json,LOCK_EX)!==strlen($json)||!chmod($dir.'/preview-access.json',0600))throw new RuntimeException();
 // Exercise SQLite using a temporary file, not the actual user database.
 $db=new PDO('sqlite:'.$dir.'/.preflight.sqlite',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
 $db->exec('CREATE TABLE probe (v INTEGER); INSERT INTO probe VALUES (1);');
 if((int)$db->query('SELECT v FROM probe')->fetchColumn()!==1)throw new RuntimeException();
 $db=null;if(!unlink($dir.'/.preflight.sqlite'))throw new RuntimeException();
 if(!mkdir($dir.'/sessions',0700))throw new RuntimeException();
}catch(Throwable $e){stop('Private directory setup failed; inspect locally. Do not publish or reuse partial setup.');}
echo "Private preview prepared. No learner database created.\n";
echo "Preview username: nevisa-preview\n";
echo "Preview password (save privately, shown once): ".$token."\n";
echo "Set NEVISA_ACADEMY_PRIVATE_DIR to ".$dir." in the web PHP environment.\n";
