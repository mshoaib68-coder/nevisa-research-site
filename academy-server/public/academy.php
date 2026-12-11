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
if(!$dir||!$root||$dir===$root||str_starts_with($dir,$root.DIRECTORY_SEPARATOR)||!is_writable($dir)||(! $dev && (fileperms($dir)&0077)!==0))fail(503,'آموزشگاه هنوز آماده پذیرش نیست.');
umask(0077);
try {
 $course=json_decode(file_get_contents($dir.'/curriculum.json'),true,512,JSON_THROW_ON_ERROR);
 $db=new PDO('sqlite:'.$dir.'/academy.sqlite',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
 $db->exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
 $db->exec('CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL, first_name TEXT NOT NULL,last_name TEXT NOT NULL,password_hash TEXT NOT NULL); CREATE TABLE IF NOT EXISTS progress(user_id INTEGER NOT NULL, lesson INTEGER NOT NULL, revision INTEGER NOT NULL, best INTEGER NOT NULL, passed INTEGER NOT NULL, PRIMARY KEY(user_id,lesson,revision), FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE); CREATE TABLE IF NOT EXISTS rate(k TEXT PRIMARY KEY, count INTEGER NOT NULL, since INTEGER NOT NULL);');
} catch(Throwable $e){fail(503,'آموزشگاه هنوز آماده پذیرش نیست.');}
ini_set('session.use_strict_mode','1');ini_set('session.use_only_cookies','1');
session_name('nevisa_academy');session_set_cookie_params(['httponly'=>true,'secure'=>!$dev,'samesite'=>'Lax','path'=>'/']);session_start();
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
function progress(PDO $db,int $uid,int $v):array{$q=$db->prepare('SELECT lesson,best,passed FROM progress WHERE user_id=? AND revision=?');$q->execute([$uid,$v]);$p=[];foreach($q as $r)$p[(int)$r['lesson']]=$r;return $p;}
function unlocked(array $p,int $n):bool{for($i=0;$i<$n;$i++)if(empty($p[$i]['passed']))return false;return true;}
$uid=(int)($_SESSION['uid']??0);$v=(int)$course['version'];$lessons=$course['lessons'];$error='';$feedback=null;
$index=filter_var($_GET['lesson']??'0',FILTER_VALIDATE_INT,['options'=>['min_range'=>0,'max_range'=>count($lessons)-1]]);
if($index===false)fail(404,'درس موجود نیست.');
if($_SERVER['REQUEST_METHOD']==='POST'){
 if(!is_string($_POST['csrf']??null)||!hash_equals($_SESSION['csrf'],$_POST['csrf']))fail(403,'درخواست معتبر نیست.');
 $action=$_POST['action']??'';
 if($action==='register'||$action==='login'){
  if($uid)go();
  $name=is_string($_POST['username']??null)?strtolower(trim($_POST['username'])):'';
  $pw=is_string($_POST['password']??null)?$_POST['password']:'';
  $ip=hash('sha256',$_SERVER['REMOTE_ADDR']??'unknown');
  limit($db,'ip:'.$ip,30,900);limit($db,'user:'.hash('sha256',$name),8,900);
  if(!preg_match('/^[a-z0-9_]{3,40}$/D',$name)||strlen($pw)>72||strlen($pw)<12){$error='نام کاربری انگلیسی ۳ تا ۴۰ نویسه و رمز عبور حداقل ۱۲ نویسه و حداکثر ۷۲ بایت باشد.';}
  elseif($action==='register'){
   $first=is_string($_POST['first_name']??null)?trim($_POST['first_name']):'';$last=is_string($_POST['last_name']??null)?trim($_POST['last_name']):'';
   if(!preg_match('/^[\p{L}\p{M}\p{Zs}\x{200C}\-]{1,80}$/uD',$first)||!preg_match('/^[\p{L}\p{M}\p{Zs}\x{200C}\-]{1,80}$/uD',$last))$error='نام و نام خانوادگی معتبر وارد کنید.';
   else{try{$q=$db->prepare('INSERT INTO users(username,first_name,last_name,password_hash) VALUES(?,?,?,?)');$q->execute([$name,$first,$last,password_hash($pw,PASSWORD_DEFAULT)]);$uid=(int)$db->lastInsertId();}catch(PDOException $e){$error='عضویت انجام نشد؛ نام کاربری دیگری انتخاب کنید.';}}
  }else{$q=$db->prepare('SELECT id,password_hash FROM users WHERE username=?');$q->execute([$name]);$row=$q->fetch(PDO::FETCH_ASSOC);$hash=$row['password_hash']??'$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.';if(password_verify($pw,$hash)&&$row)$uid=(int)$row['id'];else $error='نام کاربری یا رمز عبور درست نیست.';}
  if($uid){session_regenerate_id(true);$_SESSION=['uid'=>$uid,'last'=>time(),'csrf'=>bin2hex(random_bytes(32))];go();}
 }elseif(!$uid)fail(403,'ابتدا وارد حساب کاربری شوید.');
 elseif($action==='logout'){$_SESSION=[];session_destroy();go();}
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
$student=null;if($uid){$q=$db->prepare('SELECT first_name,last_name,username FROM users WHERE id=?');$q->execute([$uid]);$student=$q->fetch(PDO::FETCH_ASSOC);if(!$student){$_SESSION=[];go();}}
$points=array_sum(array_map(fn($r)=>(int)$r['best']*10,$p));$passed=count(array_filter($p,fn($r)=>!empty($r['passed'])));
?><!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>آموزشگاه نویسا | رشد</title><style>
*{box-sizing:border-box}body{margin:0;background:#f2f6f4;color:#17332e;font:16px/1.95 Tahoma,Arial,sans-serif}header{background:#fff;padding:16px 5%;border-bottom:1px solid #d4e1db;display:flex;justify-content:space-between;gap:12px;align-items:center}header strong{color:#07645a;font-size:20px}main{max-width:1350px;margin:auto;padding:24px;display:grid;grid-template-columns:minmax(220px,300px) minmax(0,1fr);gap:24px}.panel{background:#fff;border:1px solid #d9e4de;border-radius:14px;padding:24px;min-width:0}aside{align-self:start;position:sticky;top:16px}h1,h2,h3{line-height:1.55;color:#153f37}h1{font-size:clamp(22px,3vw,32px)}h2{font-size:20px}p{margin:12px 0}a{color:#07645a}button,.btn{background:#08765e;color:white;border:0;padding:12px 20px;min-height:44px;border-radius:8px;font:inherit;cursor:pointer;display:inline-block;text-decoration:none}button.secondary{background:#e7f0eb;color:#17483c}label{display:block;margin:12px 0}input:not([type=radio]){display:block;width:100%;padding:10px;border:1px solid #b7c8bf;border-radius:8px;font:inherit}input[type=radio]{accent-color:#08765e}fieldset{min-width:0;border:1px solid #d9e4de;border-radius:10px;margin:16px 0;padding:14px}legend{font-weight:bold}fieldset label{min-height:44px;padding:8px;border-radius:6px;background:#f5f8f6}a:focus-visible,button:focus-visible,input:focus-visible{outline:3px solid #a56e1e;outline-offset:3px}.step{display:block;padding:11px;margin:8px 0;border:1px solid #d7e4dc;border-radius:9px;text-decoration:none}.locked{color:#596a63;background:#f3f5f4}.active{border:2px solid #08765e;background:#eef7f2}.done{color:#07645a}.note{font-size:.88rem;color:#465c53}progress{width:100%;accent-color:#08765e}.reading{max-width:76ch;margin:auto}.auth{max-width:900px;grid-template-columns:1fr 1fr}.error{color:#9b271d}.account{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.account form{margin:0}@media(max-width:780px){main,.auth{grid-template-columns:1fr;padding:12px;gap:12px}aside{position:static}.panel{padding:16px}header{padding:12px;flex-wrap:wrap}}
</style></head><body><header><strong>آموزشگاه نویسا</strong><?php if($uid):?><div class="account"><?=e($student['first_name'].' '.$student['last_name'])?> | <?=e($points)?> امتیاز<form method="post"><?=csrf()?><button class="secondary" name="action" value="logout">خروج</button></form></div><?php endif;?></header>
<?php if(!$uid):?><main class="auth"><section class="panel"><h1>عضویت رایگان</h1><p>دوره رشد؛ علی صفایی حائری</p><?php if($error):?><p class="error" role="alert"><?=e($error)?></p><?php endif;?><form method="post"><?=csrf()?><label>نام<input name="first_name" required maxlength="80" autocomplete="given-name"></label><label>نام خانوادگی<input name="last_name" required maxlength="80" autocomplete="family-name"></label><label>نام کاربری<input name="username" required pattern="[a-zA-Z0-9_]{3,40}" autocomplete="username" dir="ltr"></label><label>رمز عبور<input type="password" name="password" required minlength="12" maxlength="72" autocomplete="new-password"></label><p class="note">اطلاعات حساب و پیشرفت آموزشی برای ارائه دوره استفاده می‌شود. رمز عبور به صورت هش ذخیره می‌شود. ایمیل و شماره همراه اجباری نیست.</p><button name="action" value="register">عضویت</button></form></section><section class="panel"><h2>ورود به حساب کاربری</h2><form method="post"><?=csrf()?><label>نام کاربری<input name="username" required autocomplete="username" dir="ltr"></label><label>رمز عبور<input type="password" name="password" required autocomplete="current-password"></label><button name="action" value="login">ورود</button></form></section></main>
<?php else:?><main><aside class="panel"><h2>دوره رشد</h2><p><?=e($passed)?> از <?=e(count($course['roadmap']))?> جلسه تکمیل شده</p><progress value="<?=e($passed)?>" max="<?=e(count($course['roadmap']))?>"></progress><h3>دوره و جلسات</h3><?php foreach($course['roadmap'] as $i=>$title):if($i<count($lessons)&&unlocked($p,$i)):?><a class="step <?=$i===$index?'active':''?>" href="?lesson=<?=$i?>"><?=e($i+1)?>. <?=e($title)?> <?=!empty($p[$i]['passed'])?'✓':''?></a><?php else:?><span class="step locked" aria-disabled="true"><?=e($i+1)?>. <?=e($title)?> — قفل</span><?php endif;endforeach;?><h3>کارنامه</h3><?php foreach($p as $i=>$r):?><p class="note">جلسه <?=e($i+1)?>: <?=e($r['best']*10)?> امتیاز · <?=!empty($r['passed'])?'قبول':'نیازمند مرور'?></p><?php endforeach;?></aside><section class="panel reading"><p class="note">جلسه <?=e($index+1)?> | <?=e($course['course'])?></p><h1><?=e($lessons[$index]['title'])?></h1>
<?php if($feedback):?><h2><?=e($feedback['score'])?> از <?=e($feedback['total'])?> پاسخ درست</h2><p><?=!empty($feedback['pass'])?'آزمون را با موفقیت گذراندید.':'برای قبولی، دست‌کم ۸۰ درصد پاسخ درست لازم است.'?></p><?php foreach($feedback['details'] as $i=>$r):?><p><?=e($i+1)?>. <?=$r['ok']?'درست':'نیازمند مرور'?> — <?=e($r['text'])?></p><?php endforeach;?><a class="btn" href="?lesson=<?=$index?>">مرور درس</a><?php if($feedback['pass']&&$index+1<count($lessons)):?> <a class="btn" href="?lesson=<?=$index+1?>">درس بعدی</a><?php elseif($feedback['pass']):?><p>دوره را با موفقیت به پایان رساندید. کارنامه شما در حساب کاربری محفوظ است.</p><?php endif;?>
<?php elseif($quiz):?><h2>آزمون جلسه</h2><form method="post"><?=csrf()?><?php foreach($lessons[$index]['questions'] as $i=>$q):?><fieldset><legend><?=e($i+1)?>. <?=e($q['prompt'])?></legend><?php foreach($q['options'] as $j=>$option):?><label><input type="radio" name="answers[<?=$i?>]" value="<?=$j?>" required> <?=e($option)?></label><?php endforeach;?></fieldset><?php endforeach;?><button name="action" value="quiz">ثبت پاسخ‌ها</button></form><a href="?lesson=<?=$index?>">بازگشت به درس</a>
<?php else:foreach($lessons[$index]['body'] as $s):if(str_starts_with($s,'## ')):?><h2><?=e(substr($s,3))?></h2><?php else:?><p><?=e($s)?></p><?php endif;endforeach;?><p class="note">برای مطالعه بیشتر: <?=e($course['source'])?>، <?=e('صص '.$lessons[$index]['pages'])?>.</p><form method="post"><?=csrf()?><button name="action" value="read">مطالعه را کامل کردم؛ شروع آزمون</button></form><?php endif;?></section></main><?php endif;?></body></html>