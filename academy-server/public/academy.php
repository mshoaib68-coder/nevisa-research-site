<?php
declare(strict_types=1);
// This server application is deliberately excluded from the public static FTP allowlist.
ini_set('display_errors','0');
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-store, private');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
function fail(int $status,string $msg): never { http_response_code($status); exit($msg); }
$dev=PHP_SAPI==='cli-server' && getenv('NEVISA_ACADEMY_TEST')==='1';
if(!$dev && (empty($_SERVER['HTTPS']) || $_SERVER['HTTPS']==='off')) fail(403,'اتصال امن لازم است.');
$private=getenv('NEVISA_ACADEMY_PRIVATE_DIR');
$dir=$private?realpath($private):false;
$root=realpath($_SERVER['DOCUMENT_ROOT']??__DIR__);
if(!$dir||!$root||$dir===$root||str_starts_with($dir,$root.DIRECTORY_SEPARATOR)||str_starts_with($root,$dir.DIRECTORY_SEPARATOR)||!is_writable($dir)||(! $dev && (fileperms($dir)&0077)!==0))fail(503,'آموزشگاه هنوز آماده پذیرش نیست.');
umask(0077);
// Public access requires explicit server configuration and a separate private data directory.
$publicMode=getenv('NEVISA_ACADEMY_MODE')==='public';
$gateFile=$dir.'/preview-access.json';
$publicConfig=$dir.'/public-access.json';
$publicAdminHash=null;
if($publicMode){
 if(file_exists($gateFile)||is_link($gateFile)||is_link($publicConfig)||!is_file($publicConfig)||!is_readable($publicConfig)||(fileperms($publicConfig)&0077)!==0)fail(503,'آموزشگاه هنوز آماده پذیرش نیست.');
 try{$cfg=json_decode(file_get_contents($publicConfig),true,512,JSON_THROW_ON_ERROR);}catch(Throwable $ex){fail(503,'آموزشگاه هنوز آماده پذیرش نیست.');}
 if(($cfg['mode']??'')!=='public-v1'||!is_string($cfg['admin_hash']??null)||empty(password_get_info($cfg['admin_hash'])['algo']))fail(503,'آموزشگاه هنوز آماده پذیرش نیست.');
 $publicAdminHash=$cfg['admin_hash'];
 header('X-Robots-Tag: noindex, nofollow, noarchive');
}elseif(!$dev||file_exists($gateFile)){
 if(is_link($gateFile)||!is_file($gateFile)||!is_readable($gateFile)||(fileperms($gateFile)&0077)!==0)fail(503,'آموزشگاه هنوز آماده پذیرش نیست.');
 try{$gate=json_decode(file_get_contents($gateFile),true,512,JSON_THROW_ON_ERROR);}catch(Throwable $ex){fail(503,'آموزشگاه هنوز آماده پذیرش نیست.');}
 if(($gate['mode']??'')!=='owner-preview'||!is_string($gate['token_sha256']??null)||!preg_match('/^[a-f0-9]{64}$/D',$gate['token_sha256']))fail(503,'آموزشگاه هنوز آماده پذیرش نیست.');
 $previewUser=$_SERVER['PHP_AUTH_USER']??'';$previewPassword=$_SERVER['PHP_AUTH_PW']??'';
 if($previewUser!=='nevisa-preview'||!is_string($previewPassword)||!preg_match('/^[a-f0-9]{64}$/D',$previewPassword)||!hash_equals($gate['token_sha256'],hash('sha256',$previewPassword))){
  header('WWW-Authenticate: Basic realm="Nevisa Academy Preview", charset="UTF-8"');fail(401,'دسترسی آزمایشی محدود است.');
 }
 header('X-Robots-Tag: noindex, nofollow, noarchive');
}
foreach(['curriculum.json','academy.sqlite','academy.sqlite-wal','academy.sqlite-shm','academy.sqlite-journal'] as $privateFile){
 $candidate=$dir.'/'.$privateFile;if(is_link($candidate)||(! $dev&&file_exists($candidate)&&(!is_file($candidate)||(fileperms($candidate)&0077)!==0)))fail(503,'آموزشگاه هنوز آماده پذیرش نیست.');
}
try {
 $course=json_decode(file_get_contents($dir.'/curriculum.json'),true,512,JSON_THROW_ON_ERROR);
 $db=new PDO('sqlite:'.$dir.'/academy.sqlite',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
 $db->exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
 $db->exec('CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL, first_name TEXT NOT NULL,last_name TEXT NOT NULL,password_hash TEXT NOT NULL, recovery_hash TEXT, auth_epoch INTEGER NOT NULL DEFAULT 0); CREATE TABLE IF NOT EXISTS progress(user_id INTEGER NOT NULL, lesson INTEGER NOT NULL, revision INTEGER NOT NULL, best INTEGER NOT NULL, passed INTEGER NOT NULL, PRIMARY KEY(user_id,lesson,revision), FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE); CREATE TABLE IF NOT EXISTS rate(k TEXT PRIMARY KEY, count INTEGER NOT NULL, since INTEGER NOT NULL);');
 $cols=array_column($db->query('PRAGMA table_info(users)')->fetchAll(PDO::FETCH_ASSOC),'name');
 if(!in_array('recovery_hash',$cols,true))$db->exec('ALTER TABLE users ADD COLUMN recovery_hash TEXT');
 if(!in_array('auth_epoch',$cols,true))$db->exec('ALTER TABLE users ADD COLUMN auth_epoch INTEGER NOT NULL DEFAULT 0');
 // Additive migration; old accounts and progress are retained.
 $db->exec('BEGIN IMMEDIATE');
 try{
  $cols=array_column($db->query('PRAGMA table_info(users)')->fetchAll(PDO::FETCH_ASSOC),'name');
  foreach(['phone'=>'TEXT','notify_optin'=>'INTEGER NOT NULL DEFAULT 0','created_at'=>'INTEGER','last_seen'=>'INTEGER'] as $col=>$type){
   if(!in_array($col,$cols,true))$db->exec("ALTER TABLE users ADD COLUMN $col $type");
  }
  $db->exec('COMMIT');
 }catch(Throwable $ex){$db->exec('ROLLBACK');throw $ex;}
} catch(Throwable $e){fail(503,'آموزشگاه هنوز آماده پذیرش نیست.');}
ini_set('session.use_strict_mode','1');ini_set('session.use_only_cookies','1');
$sessionDir=$dir.'/sessions';if(!is_dir($sessionDir)&&!mkdir($sessionDir,0700))fail(503,'آموزشگاه آماده نیست.');if(is_link($sessionDir)||!is_writable($sessionDir)||(!$dev&&(fileperms($sessionDir)&0077)!==0))fail(503,'آموزشگاه آماده نیست.');session_save_path($sessionDir);
session_name($publicMode?'nevisa_academy_public':((!$dev||file_exists($gateFile))?'nevisa_academy_preview':'nevisa_academy'));session_set_cookie_params(['httponly'=>true,'secure'=>!$dev,'samesite'=>'Lax','path'=>'/']);session_start();
if(isset($_SESSION['last'])&&time()-$_SESSION['last']>7200){$_SESSION=[];session_regenerate_id(true);}
$_SESSION['last']=time();$_SESSION['csrf']??=bin2hex(random_bytes(32));
function e(mixed $s):string{return htmlspecialchars((string)$s,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');}
function csrf():string{return '<input type="hidden" name="csrf" value="'.e($_SESSION['csrf']).'">';}
function go(string $query=''):never{header('Location: '.$_SERVER['SCRIPT_NAME'].$query,true,303);exit;}
function limit(PDO $db,string $key,int $max,int $window):void{
 $now=time();$db->exec('BEGIN IMMEDIATE');
 try{$q=$db->prepare('SELECT count,since FROM rate WHERE k=?');$q->execute([$key]);$r=$q->fetch(PDO::FETCH_ASSOC);
 if($r&&$now-(int)$r['since']<$window&&$r['count']>=$max){$db->exec('ROLLBACK');fail(429,'تعداد درخواست‌ها زیاد است. بعداً دوباره تلاش کنید.');}
 $n=(!$r||$now-(int)$r['since']>=$window)?1:(int)$r['count']+1;$since=$n===1?$now:(int)$r['since'];
 $q=$db->prepare('INSERT INTO rate(k,count,since) VALUES(?,?,?) ON CONFLICT(k) DO UPDATE SET count=excluded.count,since=excluded.since');$q->execute([$key,$n,$since]);$db->exec('DELETE FROM rate WHERE since < '.($now-86400));$db->exec('COMMIT');}
 catch(Throwable $e){try{$db->exec('ROLLBACK');}catch(Throwable $ignored){}fail(503,'دوباره تلاش کنید.');}
}
function phone_normalize(mixed $raw):?string{
 if(!is_string($raw))return null;
 if(strlen($raw)>80)return null;
 $s=strtr(trim($raw),array_combine(preg_split('//u','۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩',-1,PREG_SPLIT_NO_EMPTY),str_split('01234567890123456789')));
 $s=preg_replace('/[\s-]+/u','',$s);
 if(str_starts_with($s,'+98'))$s='0'.substr($s,3);
 elseif(str_starts_with($s,'0098'))$s='0'.substr($s,4);
 return preg_match('/^09[0-9]{9}$/D',$s)?$s:null;
}
function progress(PDO $db,int $uid,int $v):array{$q=$db->prepare('SELECT lesson,best,passed FROM progress WHERE user_id=? AND revision=?');$q->execute([$uid,$v]);$p=[];foreach($q as $r)$p[(int)$r['lesson']]=$r;return $p;}
function unlocked(array $p,int $n):bool{for($i=0;$i<$n;$i++)if(empty($p[$i]['passed']))return false;return true;}
$uid=(int)($_SESSION['uid']??0);
if($uid){$q=$db->prepare('SELECT auth_epoch FROM users WHERE id=?');$q->execute([$uid]);$epoch=$q->fetchColumn();if($epoch===false||(int)$epoch!==(int)($_SESSION['epoch']??0)){$_SESSION=[];session_regenerate_id(true);go();}}
$view=is_string($_GET['view']??null)?$_GET['view']:'lesson';
if(!in_array($view,['lesson','report','profile','settings','recover','admin'],true))fail(404,'صفحه موجود نیست.');
$v=(int)$course['version'];$lessons=$course['lessons'];$error='';$feedback=null;
if($uid && time()-(int)($_SESSION['activity_saved']??0)>300){
 $q=$db->prepare('UPDATE users SET last_seen=? WHERE id=?');$q->execute([time(),$uid]);$_SESSION['activity_saved']=time();
}
// Administrator credential is configured on the host only, never in Git.
if($view==='admin'){
 $adminHash=$publicMode?$publicAdminHash:getenv('NEVISA_ACADEMY_ADMIN_HASH');
 if(!is_string($adminHash)||empty(password_get_info($adminHash)['algo']))fail(503,'پنل مدیریت هنوز تنظیم نشده است.');
 $adminOK=isset($_SESSION['admin_until'],$_SESSION['admin_fingerprint'])&&$_SESSION['admin_until']>time()&&hash_equals(hash('sha256',$adminHash),$_SESSION['admin_fingerprint']);
 $adminError='';
 if($_SERVER['REQUEST_METHOD']==='POST'){
  if(!is_string($_POST['csrf']??null)||!hash_equals($_SESSION['csrf'],$_POST['csrf']))fail(403,'درخواست معتبر نیست.');
  $a=$_POST['action']??'';
  if($a==='admin-login'){
   limit($db,'admin-ip:'.hash('sha256',$_SERVER['REMOTE_ADDR']??'unknown'),5,900);
   $secret=$_POST['admin_password']??'';
   if(is_string($secret)&&strlen($secret)<=72&&password_verify($secret,$adminHash)){
    session_regenerate_id(true);$_SESSION['csrf']=bin2hex(random_bytes(32));$_SESSION['admin_until']=time()+1800;$_SESSION['admin_fingerprint']=hash('sha256',$adminHash);go('?view=admin');
   }$adminError='رمز مدیریت درست نیست.';
  }elseif(!$adminOK)fail(403,'دسترسی مدیریت لازم است.');
  elseif($a==='admin-logout'){unset($_SESSION['admin_until'],$_SESSION['admin_fingerprint']);session_regenerate_id(true);go('?view=admin');}
  elseif($a!=='admin-export')fail(400,'درخواست نامعتبر است.');
 }
 $sql='SELECT u.id,u.first_name,u.last_name,u.username,u.phone,u.notify_optin,u.created_at,u.last_seen,COALESCE(SUM(p.passed),0) AS completed,COALESCE(SUM(p.best)*10,0) AS points FROM users u LEFT JOIN progress p ON p.user_id=u.id AND p.revision=? GROUP BY u.id ORDER BY u.id DESC';
 function adminDate($n):string{return $n?gmdate('Y-m-d H:i',(int)$n).' UTC':'نامشخص';}
 function csvSafe($s):string{$s=(string)$s;return preg_match('/^[\s]*[=+@\-]/u',$s)?"'".$s:$s;}
 if($adminOK&&$_SERVER['REQUEST_METHOD']==='POST'&&($_POST['action']??'')==='admin-export'){
  header('Content-Type: text/csv; charset=utf-8');header('Content-Disposition: attachment; filename="nevisa-members.csv"');
  $out=fopen('php://output','w');fwrite($out,"\xEF\xBB\xBF");
  fputcsv($out,['نام','نام خانوادگی','نام کاربری','شماره همراه (تأییدنشده)','رضایت اطلاع‌رسانی','تاریخ عضویت','آخرین فعالیت','جلسات تکمیل‌شده','امتیاز'],',','"','');
  $q=$db->prepare($sql);$q->execute([$v]);while($r=$q->fetch(PDO::FETCH_ASSOC)){
   fputcsv($out,[csvSafe($r['first_name']),csvSafe($r['last_name']),csvSafe($r['username']),$r['phone']?"'".$r['phone']:'', $r['notify_optin']?'بله':'خیر',adminDate($r['created_at']),adminDate($r['last_seen']),$r['completed'],$r['points']],',','"','');
  }fclose($out);exit;
 }
 ?><!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>مدیریت آکادمی نویسا</title><style>body{font:16px/1.8 Tahoma,Arial;background:#f2f6f4;color:#17332e;margin:24px}main{max-width:1200px;margin:auto;background:white;padding:24px;border-radius:12px}input,button{font:inherit;padding:8px;margin:5px}button{background:#08765e;color:white;border:0;border-radius:6px}table{border-collapse:collapse;width:100%;white-space:nowrap}td,th{padding:8px;border-bottom:1px solid #ddd;text-align:right}.scroll{overflow:auto}.error{color:#9b271d}label{display:block}</style><main><h1>مدیریت خصوصی آکادمی نویسا</h1>
 <?php if(!$adminOK):?><p>ورود فقط برای مدیر مجاز است.</p><?php if($adminError):?><p class="error"><?=e($adminError)?></p><?php endif;?><form method="post"><?=csrf()?><label>رمز مستقل مدیریت<input type="password" name="admin_password" required autocomplete="current-password"></label><button name="action" value="admin-login">ورود مدیر</button></form>
 <?php else:
 $total=(int)$db->query('SELECT COUNT(*) FROM users')->fetchColumn();
 $active=$db->prepare('SELECT COUNT(*) FROM users WHERE last_seen>=?');$active->execute([time()-7*86400]);
 $done=$db->prepare('SELECT COUNT(*) FROM (SELECT user_id FROM progress WHERE revision=? AND passed=1 GROUP BY user_id HAVING COUNT(*)>=?)');$done->execute([$v,count($lessons)]);
 $q=$db->prepare($sql);$q->execute([$v]);
 $search=is_string($_GET['q']??null)?trim($_GET['q']):'';$page=max(1,min(1000000,(int)($_GET['page']??1)));$skip=($page-1)*100;$matched=0;$rows=[];
 while($r=$q->fetch(PDO::FETCH_ASSOC)){
  if($search!==''&&!str_contains($r['first_name'].' '.$r['last_name'].' '.$r['username'].' '.$r['phone'],$search))continue;
  if($matched>=$skip&&count($rows)<100)$rows[]=$r;$matched++;
 }
 ?><p>کل اعضا: <?=e($total)?> | فعال در هفت روز اخیر: <?=e($active->fetchColumn())?> | پایان دوره: <?=e($done->fetchColumn())?></p><form method="get"><input type="hidden" name="view" value="admin"><label>جست‌وجوی نام یا شماره<input name="q" value="<?=e($search)?>"></label><button>جست‌وجو</button></form><form method="post"><?=csrf()?><button name="action" value="admin-export">دریافت همه اعضا (CSV قابل بازکردن در اکسل)</button><button name="action" value="admin-logout">خروج مدیر</button></form><p>شماره‌های همراه هنوز تأیید پیامکی نشده‌اند. داده‌های اعضای قبلی در صورت ثبت‌نشدن، نامشخص نمایش داده می‌شوند.</p><div class="scroll"><table><thead><tr><th>نام</th><th>نام کاربری</th><th>شماره همراه</th><th>رضایت پیام</th><th>عضویت</th><th>آخرین فعالیت</th><th>جلسات</th><th>امتیاز</th></tr></thead><tbody><?php foreach($rows as $r):?><tr><td><?=e($r['first_name'].' '.$r['last_name'])?></td><td><?=e($r['username'])?></td><td><bdi><?=e($r['phone']??'ثبت نشده')?></bdi></td><td><?=$r['notify_optin']?'بله':'خیر'?></td><td><?=e(adminDate($r['created_at']))?></td><td><?=e(adminDate($r['last_seen']))?></td><td><?=e($r['completed'])?></td><td><?=e($r['points'])?></td></tr><?php endforeach;?></tbody></table></div><p>نتایج: <?=e($matched)?> | صفحه <?=e($page)?> <?php if($page>1):?><a href="?view=admin&amp;page=<?=e($page-1)?>&amp;q=<?=e(rawurlencode($search))?>">قبلی</a> <?php endif;?><?php if($matched>$page*100):?><a href="?view=admin&amp;page=<?=e($page+1)?>&amp;q=<?=e(rawurlencode($search))?>">بعدی</a><?php endif;?></p><?php endif;?></main></html><?php exit;
}
$index=filter_var($_GET['lesson']??'0',FILTER_VALIDATE_INT,['options'=>['min_range'=>0,'max_range'=>count($lessons)-1]]);
if($index===false)fail(404,'درس موجود نیست.');
if($_SERVER['REQUEST_METHOD']==='POST'){
 if(!is_string($_POST['csrf']??null)||!hash_equals($_SESSION['csrf'],$_POST['csrf']))fail(403,'درخواست معتبر نیست.');
 $action=$_POST['action']??'';
 if($action==='recover'){
 if($uid)go('?view=settings');
 $name=is_string($_POST['username']??null)?strtolower(trim($_POST['username'])):'';
 $code=is_string($_POST['recovery_code']??null)?strtolower(trim($_POST['recovery_code'])):'';
 $pw=is_string($_POST['new_password']??null)?$_POST['new_password']:'';
 limit($db,'recover-ip:'.hash('sha256',$_SERVER['REMOTE_ADDR']??'unknown'),15,900);
 limit($db,'recover-user:'.hash('sha256',$name),5,900);
 $error='بازیابی انجام نشد؛ اطلاعات را بررسی کنید.';
 if(preg_match('/^[a-z0-9_]{3,40}$/D',$name)&&preg_match('/^[a-f0-9]{32}$/D',$code)&&strlen($pw)>=12&&strlen($pw)<=72){
  $q=$db->prepare('UPDATE users SET password_hash=?,recovery_hash=NULL,auth_epoch=auth_epoch+1 WHERE username=? AND recovery_hash=?');
  $q->execute([password_hash($pw,PASSWORD_DEFAULT),$name,hash('sha256',$code)]);
  if($q->rowCount()===1){$_SESSION['notice']='رمز عبور تغییر کرد. با رمز جدید وارد شوید.';go();}
 }
 $view='recover';
 }elseif($action==='register'||$action==='login'){
  if($uid)go();
  $name=is_string($_POST['username']??null)?strtolower(trim($_POST['username'])):'';
  $pw=is_string($_POST['password']??null)?$_POST['password']:'';
  $ip=hash('sha256',$_SERVER['REMOTE_ADDR']??'unknown');
  limit($db,'ip:'.$ip,30,900);limit($db,'user:'.hash('sha256',$name),8,900);
  if(!preg_match('/^[a-z0-9_]{3,40}$/D',$name)||strlen($pw)>72||strlen($pw)<12){$error='نام کاربری انگلیسی ۳ تا ۴۰ نویسه و رمز عبور حداقل ۱۲ نویسه و حداکثر ۷۲ بایت باشد.';}
  elseif($action==='register'){
   $first=is_string($_POST['first_name']??null)?trim($_POST['first_name']):'';$last=is_string($_POST['last_name']??null)?trim($_POST['last_name']):'';
   if(!preg_match('/^[\p{L}\p{M}\p{Zs}\x{200C}\-]{1,80}$/uD',$first)||!preg_match('/^[\p{L}\p{M}\p{Zs}\x{200C}\-]{1,80}$/uD',$last))$error='نام و نام خانوادگی معتبر وارد کنید.';
   elseif(!($phone=phone_normalize($_POST['phone']??null)))$error='شماره همراه معتبر ۱۱ رقمی وارد کنید.';
   else{try{$q=$db->prepare('INSERT INTO users(username,first_name,last_name,password_hash,phone,notify_optin,created_at,last_seen) VALUES(?,?,?,?,?,?,?,?)');$q->execute([$name,$first,$last,password_hash($pw,PASSWORD_DEFAULT),$phone,(int)(($_POST['notify_optin']??'')==='yes'),time(),time()]);$uid=(int)$db->lastInsertId();}catch(PDOException $e){$error=($e->errorInfo[1]??0)===19?'نام کاربری قبلاً ثبت شده است.':'عضویت انجام نشد؛ دوباره تلاش کنید.';}}
  }else{$q=$db->prepare('SELECT id,password_hash FROM users WHERE username=?');$q->execute([$name]);$row=$q->fetch(PDO::FETCH_ASSOC);$hash=$row['password_hash']??'$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.';if(password_verify($pw,$hash)&&$row)$uid=(int)$row['id'];else $error='نام کاربری یا رمز عبور درست نیست.';}
  if($uid){session_regenerate_id(true);$q=$db->prepare('SELECT auth_epoch FROM users WHERE id=?');$q->execute([$uid]);$_SESSION=['uid'=>$uid,'epoch'=>(int)$q->fetchColumn(),'last'=>time(),'csrf'=>bin2hex(random_bytes(32))];go();}
 }elseif(!$uid)fail(403,'ابتدا وارد حساب کاربری شوید.');
 elseif($action==='logout'){$_SESSION=[];session_destroy();go();}
 elseif(in_array($action,['recovery-code','change-password','edit-profile','edit-contact','delete-account'],true)){
  limit($db,'settings:'.$uid,12,900);
  $current=is_string($_POST['current_password']??null)?$_POST['current_password']:'';
  $q=$db->prepare('SELECT password_hash FROM users WHERE id=?');$q->execute([$uid]);$hash=$q->fetchColumn();
  if(!$hash||strlen($current)>72||!password_verify($current,$hash)){$error='رمز فعلی درست نیست.';$view='settings';}
  elseif($action==='recovery-code'){
   $code=bin2hex(random_bytes(16));$q=$db->prepare('UPDATE users SET recovery_hash=? WHERE id=?');$q->execute([hash('sha256',$code),$uid]);$_SESSION['new_recovery_code']=$code;go('?view=settings');
  }elseif($action==='change-password'){
   $new=is_string($_POST['new_password']??null)?$_POST['new_password']:'';
   if(strlen($new)<12||strlen($new)>72){$error='رمز جدید باید ۱۲ تا ۷۲ بایت باشد.';$view='settings';}
   else{$q=$db->prepare('UPDATE users SET password_hash=?,auth_epoch=auth_epoch+1,recovery_hash=NULL WHERE id=?');$q->execute([password_hash($new,PASSWORD_DEFAULT),$uid]);$_SESSION=[];session_regenerate_id(true);$_SESSION['notice']='رمز تغییر کرد. دوباره وارد شوید و کد بازیابی تازه بگیرید.';go();}
  }elseif($action==='edit-contact'){
   $phone=phone_normalize($_POST['phone']??null);
   if(!$phone){$error='شماره همراه معتبر وارد کنید.';$view='settings';}
   else{$q=$db->prepare('UPDATE users SET phone=?,notify_optin=? WHERE id=?');$q->execute([$phone,(int)(($_POST['notify_optin']??'')==='yes'),$uid]);go('?view=settings');}
  }elseif($action==='edit-profile'){
   $first=is_string($_POST['first_name']??null)?trim($_POST['first_name']):'';$last=is_string($_POST['last_name']??null)?trim($_POST['last_name']):'';
   if(!preg_match('/^[\p{L}\p{M}\p{Zs}\x{200C}\-]{1,80}$/uD',$first)||!preg_match('/^[\p{L}\p{M}\p{Zs}\x{200C}\-]{1,80}$/uD',$last)){$error='نام و نام خانوادگی معتبر وارد کنید.';$view='settings';}
   else{$q=$db->prepare('UPDATE users SET first_name=?,last_name=? WHERE id=?');$q->execute([$first,$last,$uid]);go('?view=profile');}
  }else{
   if(($_POST['confirm_delete']??'')!=='yes'){$error='حذف حساب را تأیید کنید.';$view='settings';}
   else{$q=$db->prepare('DELETE FROM users WHERE id=?');$q->execute([$uid]);$_SESSION=[];session_regenerate_id(true);$_SESSION['notice']='حساب و پیشرفت آموزشی حذف شد.';go();}
  }
 }
 else{
  $p=progress($db,$uid,$v);if(!unlocked($p,$index))fail(403,'ابتدا درس قبلی را کامل کنید.');
  if($action==='read'){$_SESSION['read'][$v][$index]=true;go('?lesson='.$index.'&quiz=1');}
  if($action==='quiz'){
   if(empty($_SESSION['read'][$v][$index]))fail(403,'ابتدا مطالعه درس را کامل کنید.');
   $qs=$lessons[$index]['questions'];$answers=$_POST['answers']??null;
   if(!is_array($answers)||count($answers)!==count($qs))fail(400,'تمام سؤال‌ها را پاسخ دهید.');
   $score=0;$details=[];foreach($qs as $i=>$q){$a=filter_var($answers[$i]??null,FILTER_VALIDATE_INT,['options'=>['min_range'=>0,'max_range'=>3]]);if($a===false||$a===null)fail(400,'پاسخ نامعتبر است.');$ok=$a===$q['correct'];$score+=(int)$ok;$details[]=['ok'=>$ok,'text'=>$q['feedback']];}
   $pass=$score*100>=count($qs)*80;$q=$db->prepare('INSERT INTO progress(user_id,lesson,revision,best,passed) VALUES(?,?,?,?,?) ON CONFLICT(user_id,lesson,revision) DO UPDATE SET best=max(best,excluded.best),passed=max(passed,excluded.passed)');$q->execute([$uid,$index,$v,$score,(int)$pass]);$_SESSION['feedback']=['index'=>$index,'score'=>$score,'total'=>count($qs),'pass'=>$pass,'details'=>$details];go('?lesson='.$index.'&result=1');
  }
  fail(400,'درخواست نامعتبر است.');
 }
}
$p=$uid?progress($db,$uid,$v):[];
if($uid&&!unlocked($p,$index))fail(403,'این درس هنوز قفل است.');
$quiz=$uid&&!empty($_GET['quiz'])&&!empty($_SESSION['read'][$v][$index]);
if($uid&&!empty($_GET['quiz'])&&!$quiz)fail(403,'ابتدا مطالعه درس را کامل کنید.');
if($uid&&!empty($_GET['result'])){$feedback=$_SESSION['feedback']??null;if(($feedback['index']??-1)!==$index)$feedback=null;}
$student=null;if($uid){$q=$db->prepare('SELECT first_name,last_name,username,phone,notify_optin FROM users WHERE id=?');$q->execute([$uid]);$student=$q->fetch(PDO::FETCH_ASSOC);if(!$student){$_SESSION=[];go();}}
$notice=$_SESSION['notice']??'';unset($_SESSION['notice']);
$recoveryCode=$uid&&$view==='settings'?($_SESSION['new_recovery_code']??''):'';
if($recoveryCode!=='')unset($_SESSION['new_recovery_code']);
$nextIndex=0;while($nextIndex<count($lessons)-1&&!empty($p[$nextIndex]['passed']))$nextIndex++;
$maxPoints=array_sum(array_map(fn($l)=>count($l['questions'])*10,$lessons));
$points=array_sum(array_map(fn($r)=>(int)$r['best']*10,$p));$passed=count(array_filter($p,fn($r)=>!empty($r['passed'])));
?><!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>آموزشگاه نویسا | رشد</title><style>
*{box-sizing:border-box}body{margin:0;background:#f2f6f4;color:#17332e;font:16px/1.95 Tahoma,Arial,sans-serif}header{background:#fff;padding:16px 5%;border-bottom:1px solid #d4e1db;display:flex;justify-content:space-between;gap:12px;align-items:center}header strong{color:#07645a;font-size:20px}main{max-width:1350px;margin:auto;padding:24px;display:grid;grid-template-columns:minmax(220px,300px) minmax(0,1fr);gap:24px}.panel{background:#fff;border:1px solid #d9e4de;border-radius:14px;padding:24px;min-width:0}aside{align-self:start;position:sticky;top:16px}h1,h2,h3{line-height:1.55;color:#153f37}h1{font-size:clamp(22px,3vw,32px)}h2{font-size:20px}p{margin:12px 0}a{color:#07645a}button,.btn{background:#08765e;color:white;border:0;padding:12px 20px;min-height:44px;border-radius:8px;font:inherit;cursor:pointer;display:inline-block;text-decoration:none}button.secondary{background:#e7f0eb;color:#17483c}label{display:block;margin:12px 0}input:not([type=radio]):not([type=checkbox]){display:block;width:100%;padding:10px;border:1px solid #b7c8bf;border-radius:8px;font:inherit}input[type=radio]{accent-color:#08765e}fieldset{min-width:0;border:1px solid #d9e4de;border-radius:10px;margin:16px 0;padding:14px}legend{font-weight:bold}fieldset label{min-height:44px;padding:8px;border-radius:6px;background:#f5f8f6}a:focus-visible,button:focus-visible,input:focus-visible{outline:3px solid #a56e1e;outline-offset:3px}.step{display:block;padding:11px;margin:8px 0;border:1px solid #d7e4dc;border-radius:9px;text-decoration:none}.locked{color:#596a63;background:#f3f5f4}.active{border:2px solid #08765e;background:#eef7f2}.done{color:#07645a}.note{font-size:.88rem;color:#465c53}progress{width:100%;accent-color:#08765e}.reading{max-width:76ch;margin:auto}.auth{max-width:900px;grid-template-columns:1fr 1fr}.error{color:#9b271d}.account{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.account form{margin:0}@media(max-width:780px){main,.auth{grid-template-columns:1fr;padding:12px;gap:12px}aside{position:static}.panel{padding:16px}header{padding:12px;flex-wrap:wrap}}

:root{--green:#08765e;--ink:#17332e;--muted:#52685f;--paper:#f2f6f4;--border:#d9e4de}header{position:sticky;top:0;z-index:4;box-shadow:0 2px 12px #17332e0a}.brand{display:flex;gap:12px;align-items:center}.brandmark{display:grid;place-items:center;background:#e5f2e9;color:#07645a;border-radius:12px;width:44px;height:44px;font-size:23px}.brand small{display:block;color:var(--muted);font-size:.76rem}.workspace{grid-template-columns: minmax(150px,195px) minmax(220px,300px) minmax(0,1fr);max-width:1550px;gap:18px}.side-menu{position:sticky;top:90px;align-self:start;padding:14px}.side-menu a{display:block;padding:11px 12px;margin:6px 0;border-radius:8px;text-decoration:none;color:#25483e;min-height:44px}.side-menu a[aria-current="page"]{background:#e4f1e9;color:#075e4b;font-weight:bold}.sessions{top:90px;max-height:calc(100vh - 110px);overflow:auto;padding:16px}.step{font-size:.9rem;display:flex;gap:8px;align-items:center;justify-content:space-between}.step.locked{border-style:dashed}.step-status{font-size:.75rem;white-space:nowrap}.reading{width:100%;max-width:80ch;overflow-wrap:anywhere;margin:0 auto;padding:clamp(18px,3vw,40px)}.reading h2{margin-top:26px;border-inline-start:3px solid #08765e;padding-inline-start:12px}.reading p{line-height:2.1}.reading .primary-action{margin-top:24px;width:100%}.progress-summary{background:#edf5ef;padding:14px;border-radius:10px}.auth{margin-top:24px}.auth .panel{border-top:4px solid #08765e}.auth h1{margin-top:4px}.account form button{padding:6px 12px}.report-table{border-collapse:collapse;width:100%;font-size:.88rem}.report-table th,.report-table td{border-bottom:1px solid #d9e4de;padding:9px;text-align:right}.report-table th{background:#f0f5f2}.form-block{border-top:1px solid #d9e4de;padding-top:16px;margin-top:20px}.secret{font-family:monospace;direction:ltr;display:block;overflow-wrap:anywhere;background:#edf5ef;border:1px solid #b7c8bf;padding:12px;border-radius:8px;user-select:all}.danger{background:#9b271d}.alert{background:#e8f3eb;padding:10px 14px;border-radius:8px}.concept{margin:20px 0;padding:14px;background:#f0f6f1;border:1px solid #cddfd1;border-radius:12px}.concept-row{display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap}.concept-row span{background:white;border:1px solid #b7c8bf;border-radius:8px;padding:8px 12px}.concept-row b{color:#07645a}.concept figcaption{font-size:.85rem;margin-top:10px;color:#465c53}.skip{position:absolute;top:-150px;right:10px;background:#fff;padding:10px}.skip:focus{top:8px;z-index:10}@media(max-width:1050px){.workspace{grid-template-columns:minmax(190px,260px) minmax(0,1fr)}.side-menu{grid-column:1/-1;position:static;display:flex;flex-wrap:wrap;gap:4px}.side-menu a{margin:0}.sessions{top:90px}}@media(max-width:700px){header{position:static}.workspace{grid-template-columns:minmax(0,1fr);padding:10px;gap:12px}.side-menu{padding:8px}.sessions{position:static;max-height:none}.sessions details{display:block}.reading{grid-row:2}.side-menu a{font-size:.86rem;padding:8px}.report-table{font-size:.78rem}.report-table td,.report-table th{padding:5px}.account{font-size:.85rem}}
</style></head><body><?php if(!$publicMode&&(!$dev||file_exists($gateFile))):?><div role="status" style="padding:8px 16px;background:#edf5ef;text-align:center">نسخه مخصوص ارزیابی مدیر؛ فقط با اطلاعات آزمایشی وارد شوید.</div><?php endif;?><a class="skip" href="#main-content">رفتن به محتوای اصلی</a><header><div class="brand"><span class="brandmark" aria-hidden="true">✦</span><div><strong>آموزشگاه نویسا</strong><small>از شناخت تا رویش</small></div></div><?php if($uid):?><div class="account"><?=e($student['first_name'].' '.$student['last_name'])?> | <?=e($points)?> امتیاز<form method="post"><?=csrf()?><button class="secondary" name="action" value="logout">خروج</button></form></div><?php endif;?></header>
<?php if(!$uid&&$view==='recover'):?><main class="auth" id="main-content"><section class="panel"><h1>بازیابی رمز عبور</h1><?php if($error):?><p class="error" role="alert"><?=e($error)?></p><?php endif;?><form method="post"><?=csrf()?><label>نام کاربری<input name="username" required autocomplete="username" dir="ltr"></label><label>کد بازیابی<input name="recovery_code" required maxlength="32" autocomplete="off" dir="ltr"></label><label>رمز عبور جدید<input name="new_password" type="password" required minlength="12" maxlength="72" autocomplete="new-password"></label><button name="action" value="recover">تغییر رمز عبور</button></form><p><a href="?">بازگشت به ورود</a></p><p class="note">کد بازیابی را باید پیش‌تر در تنظیمات حساب دریافت کرده باشید.</p></section></main>
<?php elseif(!$uid):?><main class="auth" id="main-content"><section class="panel"><h1>عضویت رایگان</h1><p>دوره رشد؛ علی صفایی حائری</p><?php if($error):?><p class="error" role="alert"><?=e($error)?></p><?php endif;?><form method="post"><?=csrf()?><label>نام<input name="first_name" required maxlength="80" autocomplete="given-name"></label><label>نام خانوادگی<input name="last_name" required maxlength="80" autocomplete="family-name"></label><label>شماره همراه<input name="phone" required type="tel" inputmode="tel" autocomplete="tel" dir="ltr" maxlength="20" placeholder="09xxxxxxxxx"></label><label>نام کاربری<input name="username" required minlength="3" maxlength="40" autocomplete="username" dir="ltr"><small class="note">۳ تا ۴۰ حرف انگلیسی، عدد یا زیرخط؛ بدون @ و فاصله</small></label><label>رمز عبور<input type="password" name="password" required minlength="12" maxlength="72" autocomplete="new-password"></label><p class="note">با عضویت، نام، شماره همراه و پیشرفت آموزشی شما در فضای خصوصی آموزشگاه ثبت می‌شود. شماره هنوز تأیید پیامکی نمی‌شود. داده‌ها برای مدیریت حساب و پیشرفت دوره استفاده می‌شوند و فقط مدیر مجاز به فهرست اعضا دسترسی دارد. دریافت پیام آموزشی اختیاری است. در تنظیمات حساب می‌توانید اطلاعات تماس را تغییر دهید، دریافت پیام را لغو کنید یا حساب و پیشرفت خود را حذف کنید. دوره رایگان است. پس از ورود، کد بازیابی خود را از تنظیمات دریافت و در جای امن نگهداری کنید.</p><label><input type="checkbox" name="notify_optin" value="yes"> مایلم پیام‌های آموزشی و یادآوری دوره را دریافت کنم (اختیاری؛ قابل لغو در تنظیمات حساب).</label><button name="action" value="register">عضویت</button></form></section><section class="panel"><h2>ورود به حساب کاربری</h2><?php if($notice):?><p class="alert" role="status"><?=e($notice)?></p><?php endif;?><form method="post"><?=csrf()?><label>نام کاربری<input name="username" required autocomplete="username" dir="ltr"></label><label>رمز عبور<input type="password" name="password" required autocomplete="current-password"></label><button name="action" value="login">ورود</button></form><p><a href="?view=recover">رمز عبور را فراموش کرده‌ام</a></p></section></main>
<?php else:?><main class="workspace" id="main-content"><nav class="panel side-menu" aria-label="منوی آموزشگاه"><a href="?lesson=<?=$nextIndex?>" <?=$view==='lesson'?'aria-current="page"':''?>>دوره و جلسات</a><a href="?view=report" <?=$view==='report'?'aria-current="page"':''?>>کارنامه</a><a href="?view=profile" <?=$view==='profile'?'aria-current="page"':''?>>پروفایل</a><a href="?view=settings" <?=$view==='settings'?'aria-current="page"':''?>>تنظیمات حساب</a><a href="/">سایت نویسا</a></nav><aside class="panel sessions"><h2>دوره رشد</h2><div class="progress-summary"><p><?=e($passed)?> از <?=e(count($course['roadmap']))?> جلسه تکمیل شده</p><progress value="<?=e($passed)?>" max="<?=e(count($course['roadmap']))?>"></progress><p class="note"><?=e($points)?> از <?=e($maxPoints)?> امتیاز</p></div><details open><summary>فهرست جلسات</summary><?php foreach($course['roadmap'] as $i=>$title):if($i<count($lessons)&&unlocked($p,$i)):?><a class="step <?=$i===$index?'active':''?>" href="?lesson=<?=$i?>"><?=e($i+1)?>. <?=e($title)?> <span class="step-status"><?=!empty($p[$i]['passed'])?'✓ تکمیل':'فعال'?></span></a><?php else:?><span class="step locked" aria-disabled="true"><?=e($i+1)?>. <?=e($title)?> <span class="step-status">🔒 قفل</span></span><?php endif;endforeach;?></details></aside><section class="panel reading">
<?php if($view==='report'):?><h1>کارنامه آموزشی</h1><p>امتیاز کل: <?=e($points)?> از <?=e($maxPoints)?></p><p>مراحل تکمیل‌شده: <?=e($passed)?> از <?=e(count($lessons))?></p><table class="report-table"><thead><tr><th scope="col">جلسه</th><th scope="col">امتیاز</th><th scope="col">وضعیت</th></tr></thead><tbody><?php foreach($lessons as $i=>$l):?><tr><td><?=e($l['title'])?></td><td><?=isset($p[$i])?e($p[$i]['best']*10):'—'?></td><td><?=!empty($p[$i]['passed'])?'قبول':(isset($p[$i])?'نیازمند مرور':(unlocked($p,$i)?'آماده مطالعه':'قفل'))?></td></tr><?php endforeach;?></tbody></table><p><a class="btn" href="?lesson=<?=$nextIndex?>">ادامه یادگیری</a></p>
<?php elseif($view==='profile'):?><h1>پروفایل آموزشی</h1><p><strong>نام:</strong> <?=e($student['first_name'].' '.$student['last_name'])?></p><p><strong>نام کاربری:</strong> <bdi><?=e($student['username'])?></bdi></p><p><strong>امتیاز:</strong> <?=e($points)?></p><a class="btn" href="?view=settings">ویرایش اطلاعات حساب</a>
<?php elseif($view==='settings'):?><h1>تنظیمات حساب</h1><?php if($error):?><p class="error" role="alert"><?=e($error)?></p><?php endif;?>
<section class="form-block"><h2>ویرایش نام و نام خانوادگی</h2><form method="post"><?=csrf()?><label>نام<input name="first_name" value="<?=e($student['first_name'])?>" required maxlength="80"></label><label>نام خانوادگی<input name="last_name" value="<?=e($student['last_name'])?>" required maxlength="80"></label><label>رمز فعلی<input name="current_password" type="password" required autocomplete="current-password"></label><button name="action" value="edit-profile">ذخیره تغییرات</button></form></section>
<section class="form-block"><h2>شماره همراه و اطلاع‌رسانی</h2><form method="post"><?=csrf()?><label>شماره همراه<input type="tel" name="phone" required value="<?=e($student['phone']??'')?>" dir="ltr" maxlength="20" autocomplete="tel"></label><label><input type="checkbox" name="notify_optin" value="yes" <?=$student['notify_optin']?'checked':''?>> دریافت پیام‌های آموزشی و یادآوری (اختیاری)</label><label>رمز فعلی<input name="current_password" type="password" required autocomplete="current-password"></label><button name="action" value="edit-contact">ذخیره اطلاعات تماس</button></form></section>
<section class="form-block"><h2>تغییر رمز عبور</h2><form method="post"><?=csrf()?><label>رمز فعلی<input name="current_password" type="password" required autocomplete="current-password"></label><label>رمز جدید<input name="new_password" type="password" required minlength="12" maxlength="72" autocomplete="new-password"></label><button name="action" value="change-password">تغییر رمز</button></form></section>
<section class="form-block"><h2>کد بازیابی حساب</h2><p>کد بازیابی یک‌بارمصرف است؛ آن را خارج از سایت و در جای امن نگهداری کنید. ساخت کد تازه، کد قبلی را نامعتبر می‌کند.</p><?php if($recoveryCode):?><p role="status">کد فقط همین بار نمایش داده می‌شود.</p><code class="secret"><?=e($recoveryCode)?></code><?php endif;?><form method="post"><?=csrf()?><label>رمز فعلی<input name="current_password" type="password" required autocomplete="current-password"></label><button name="action" value="recovery-code">دریافت کد بازیابی</button></form></section>
<section class="form-block"><h2>حذف حساب</h2><p>با حذف حساب، کارنامه و پیشرفت آموزشی شما نیز حذف می‌شود.</p><form method="post"><?=csrf()?><label>رمز فعلی<input name="current_password" type="password" required autocomplete="current-password"></label><label><input type="checkbox" name="confirm_delete" value="yes" required> حذف دائمی حساب را تأیید می‌کنم.</label><button class="danger" name="action" value="delete-account">حذف حساب</button></form></section>
<?php else:?><p class="note">جلسه <?=e($index+1)?> | <?=e($course['course'])?></p><h1><?=e($lessons[$index]['title'])?></h1>
<?php if($feedback):?><h2><?=e($feedback['score'])?> از <?=e($feedback['total'])?> پاسخ درست</h2><p><?=!empty($feedback['pass'])?'آزمون را با موفقیت گذراندید.':'برای قبولی، دست‌کم ۸۰ درصد پاسخ درست لازم است.'?></p><?php foreach($feedback['details'] as $i=>$r):?><p><?=e($i+1)?>. <?=$r['ok']?'درست':'نیازمند مرور'?> — <?=e($r['text'])?></p><?php endforeach;?><a class="btn" href="?lesson=<?=$index?>">مرور درس</a><?php if($feedback['pass']&&$index+1<count($lessons)):?> <a class="btn" href="?lesson=<?=$index+1?>">درس بعدی</a><?php elseif($feedback['pass']):?><p>دوره را با موفقیت به پایان رساندید. کارنامه شما در حساب کاربری محفوظ است.</p><?php endif;?>
<?php elseif($quiz):?><h2>آزمون جلسه</h2><form method="post"><?=csrf()?><?php foreach($lessons[$index]['questions'] as $i=>$q):?><fieldset><legend><?=e($i+1)?>. <?=e($q['prompt'])?></legend><?php foreach($q['options'] as $j=>$option):?><label><input type="radio" name="answers[<?=$i?>]" value="<?=$j?>" required> <?=e($option)?></label><?php endforeach;?></fieldset><?php endforeach;?><button name="action" value="quiz">ثبت پاسخ‌ها</button></form><a href="?lesson=<?=$index?>">بازگشت به درس</a>
<?php else:foreach($lessons[$index]['body'] as $s):if(str_starts_with($s,'## ')):?><h2><?=e(substr($s,3))?></h2><?php else:?><p><?=e($s)?></p><?php endif;endforeach;?>
<?php if(!empty($lessons[$index]['diagram'])):$diagram=$lessons[$index]['diagram'];?><figure class="concept"><div class="concept-row"><?php foreach($diagram['nodes'] as $k=>$node):if($k):?><b aria-hidden="true"><?=e($diagram['connector']??'←')?></b><?php endif;?><span><?=e($node)?></span><?php endforeach;?></div><figcaption><?=e($diagram['caption'])?></figcaption></figure><?php endif;?>
<form method="post"><?=csrf()?><button class="primary-action" name="action" value="read">مطالعه را کامل کردم؛ شروع آزمون</button></form><?php endif;?><?php endif;?></section></main><?php endif;?></body></html>