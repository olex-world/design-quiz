const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');
const a=src.indexOf('const QUIZ = [');const b=src.indexOf('];',a)+2;
const IMG_SKELETON='';eval(src.slice(a,b).replace('const QUIZ','global.QUIZ'));
fs.writeFileSync(process.argv[3],JSON.stringify(QUIZ.map(q=>({q:q.q,o:q.o})),null,1));
