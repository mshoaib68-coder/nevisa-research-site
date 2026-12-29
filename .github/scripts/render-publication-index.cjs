'use strict';
const {execFileSync}=require('node:child_process');
const path=require('node:path');
function run(check){
  execFileSync('python3',[path.join(__dirname,'render-publications.py'),...(check?['--check']:[])],{stdio:'inherit'});
}
function render(html){
  run(true);
  return require('node:fs').readFileSync(path.resolve(__dirname,'../../publications.html'),'utf8');
}
if(require.main===module)run(process.argv.includes('--check'));
module.exports={render};
