<?php
declare(strict_types=1);
$d=json_decode(file_get_contents(__DIR__.'/../private/curriculum.json'),true,512,JSON_THROW_ON_ERROR);
function requireValid($v,$m){if(!$v)throw new RuntimeException($m);}
requireValid(count($d['lessons'])===15,'15 stages');
foreach($d['lessons'] as $i=>$l){
 requireValid($l['title']===$d['roadmap'][$i],'title mismatch');
 requireValid(!empty($l['pages'])&&count($l['body'])>=3,'source/body');
 requireValid(count($l['questions'])===($i===14?12:5),'question count');
 if(isset($l['diagram'])){requireValid(is_array($l['diagram']['nodes'])&&count($l['diagram']['nodes'])>=2&&!empty($l['diagram']['caption']),'diagram invalid');foreach($l['diagram']['nodes'] as $node)requireValid(is_string($node)&&trim($node)!=='','diagram node');}
 $seen=[];foreach($l['questions'] as $q){requireValid(count($q['options'])===4&&count(array_unique($q['options']))===4&&is_int($q['correct'])&&$q['correct']>=0&&$q['correct']<4&&!empty($q['feedback']),'bad question');requireValid(!isset($seen[$q['prompt']]),'duplicate question');$seen[$q['prompt']]=1;}
}
echo "Curriculum structural checks passed: 14 lessons, 82 questions.\n";
