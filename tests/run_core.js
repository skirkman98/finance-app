// Core logic tests. No Node needed: run from the repo root with
//   osascript -l JavaScript tests/run_core.js [path/to/real-bundle.json]
// Extracts the CORE block from index.html and checks it against the sample bundle and CSV fixtures.
ObjC.import('Foundation');
function read(p){return ObjC.unwrap($.NSString.stringWithContentsOfFileEncodingError($(p),$.NSUTF8StringEncoding,null));}
var args=$.NSProcessInfo.processInfo.arguments, argv=[];
for(var i=0;i<args.count;i++)argv.push(ObjC.unwrap(args.objectAtIndex(i)));
var root=ObjC.unwrap($.NSFileManager.defaultManager.currentDirectoryPath); // run from the repo root
var real=argv.filter(function(a){return /\.json$/.test(a);})[0];
var html=read(root+'/index.html');
var core=html.split('/*CORE-START*/')[1].split('/*CORE-END*/')[0];
var Core=(new Function(core+';return Core;'))();

var out=[],fails=0;
function eq(name,got,want){var ok=JSON.stringify(got)===JSON.stringify(want);if(!ok)fails++;out.push((ok?'PASS ':'FAIL ')+name+(ok?'':'  got='+JSON.stringify(got)+' want='+JSON.stringify(want)));}
function near(name,got,want){eq(name,Math.round(got*100)/100,want);}

// helpers
eq('esc',Core.esc('<a href="x">&\'</a>'),'&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
eq('parseDate us 2-digit',Core.parseDate('10/5/25'),'2025-10-05');
eq('parseDate iso',Core.parseDate('2025-10-05'),'2025-10-05');
eq('parseDate invalid',Core.parseDate('13/40/2025'),null);
eq('parseDate feb 30',Core.parseDate('2/30/2025'),null);
eq('parseAmount parens',Core.parseAmount('($1,234.50)'),-1234.5);
eq('parseAmount trailing minus',Core.parseAmount('15.49-'),-15.49);
eq('parseAmount dollar',Core.parseAmount('$ 3'),3);
eq('parseAmount junk',isNaN(Core.parseAmount('abc')),true);
eq('addMonths back',Core.addMonths('2026-01',-1),'2025-12');
eq('addMonths fwd',Core.addMonths('2026-11',3),'2027-02');
eq('slug',Core.slug('Chase Ink (Visa)!'),'chase-ink-visa');

// categories
[['UBER EATS','Dining & Entertainment'],['UBER TRIP HELP.UBER.COM','Transit'],['ONLINE PAYMENT THANK YOU','Transfers & Payments'],
 ['NETFLIX.COM','Subscriptions & Memberships'],['WHOLE FOODS MKT 10234','Groceries'],['Skyline Air','Travel'],['Streamly Video','Subscriptions & Memberships'],
 ['Greenway Market','Groceries'],['Corner Cafe','Dining & Entertainment'],['Maple Hardware','Shopping & Merchandise'],['Fork & Table Restaurant','Dining & Entertainment'],
 ['Lakeview Pharmacy','Health & Personal Care'],['Quick Gas','Transit'],['City Power & Light','Housing & Utilities'],['Oakridge Property Mgmt','Housing & Utilities'],
 ['Brightline Internet','Housing & Utilities'],['FitHouse Gym','Subscriptions & Memberships'],['Metro Transit','Transit'],['Payroll Deposit','Other']
].forEach(function(p){eq('categorize '+p[0],Core.categorize(p[0],''),p[1]);});
eq('bank category fallback',Core.categorize('ZZZ LLC','Gas/Automotive'),'Transit');

// sample bundle
var sample=JSON.parse(read(root+'/sample/sample-bundle.json'));
var v=Core.validateBundle(sample);
eq('sample valid',v.ok,true);
eq('sample counts',[v.bundle.accounts.length,v.bundle.transactions.length,v.bundle.liabilities.length],[6,584,2]);
var nw=Core.netWorth(v.bundle);
near('sample assets',nw.assets,162501.35);near('sample debts',nw.debts,2342.53);near('sample net',nw.net,160158.82);
eq('reject wrong format',Core.validateBundle({format:'x'}).ok,false);
eq('reject bad kind',Core.validateBundle({format:'finance-bundle',version:1,accounts:[{id:'a',kind:'bogus',balance:1}],transactions:[]}).ok,false);
var months=Core.monthlySpend(v.bundle.transactions);
var spendSum=v.bundle.transactions.filter(Core.isSpend).reduce(function(s,t){return s+t.amount;},0);
near('monthly sum equals spend',months.reduce(function(s,m){return s+m.total;},0),Math.round(spendSum*100)/100);
eq('months contiguous',months.every(function(m,i){return i===0||Core.addMonths(months[i-1].month,1)===m.month;}),true);
eq('transfers excluded',Core.byCategory(v.bundle.transactions).some(function(c){return c.category==='Transfers & Payments';}),false);
eq('filter 3 months',Core.monthlySpend(Core.filterTxns(v.bundle.transactions,{months:3})).length,3);
var rec=Core.detectRecurring(v.bundle.transactions).map(function(r){return r.merchant;}).sort();
eq('recurring found',rec,['BRIGHTLINE INTERNET','FITHOUSE GYM','OAKRIDGE PROPERTY MGMT','STREAMLY VIDEO','TUNEBOX MUSIC']);
eq('due in 5 days',Core.dueStatus({next_due:'2026-12-02',min_payment:41},'2026-11-27'),{key:'soon',label:'Due in 5 days'});
eq('due ok',Core.dueStatus({next_due:'2026-12-20',min_payment:41},'2026-11-27').key,'ok');
eq('nothing due',Core.dueStatus({next_due:'2026-11-20',min_payment:0},'2026-11-27').label,'Nothing due');
eq('overdue',Core.dueStatus({is_overdue:true,next_due:'2026-11-01',min_payment:20},'2026-11-27').key,'late');

// CSV fixtures: three layouts must normalize to the same dates and amounts
function load(n){var rows=Core.parseCSV(read(root+'/tests/fixtures/'+n));var h=rows[0],b=rows.slice(1);var m=Core.guessMapping(h,b);return {h:h,b:b,m:m,r:Core.normalizeCSV(b,m,'acc')};}
var A=load('format-a.csv'),B=load('format-b.csv'),C=load('format-c.csv');
eq('A rows',A.b.length,40);
eq('A mapping',[A.m.date,A.m.desc,A.m.amount,A.m.category,A.m.sign],[0,2,5,3,'negative']);
eq('B mapping',[B.m.date,B.m.desc,B.m.amount,B.m.debit,B.m.credit],[0,3,-1,5,6]);
eq('C mapping',[C.m.date,C.m.desc,C.m.amount,C.m.sign],[0,2,3,'positive']);
eq('C quoted comma kept',C.b[0][2],'Streamly Video, Inc');
function dm(x){return x.r.transactions.map(function(t){return t.date+'|'+t.amount;});}
eq('A and B agree',dm(A),dm(B));
eq('A and C agree',dm(A),dm(C));
eq('A first row',[A.r.transactions[0].date,A.r.transactions[0].amount,A.r.transactions[0].category],['2025-10-05',15.49,'Subscriptions & Memberships']);
eq('A no skips',A.r.skipped,0);
var m1=Core.mergeTransactions([],A.r.transactions),m2=Core.mergeTransactions(m1.transactions,B.r.transactions);
eq('first import',m1.added,40);
eq('re-import different bank layout adds nothing',[m2.added,m2.duplicates],[0,40]);
var dup=Core.mergeTransactions([],[{date:'2026-01-01',account:'a',merchant:'Coffee',amount:4,category:'x'},{date:'2026-01-01',account:'a',merchant:'Coffee',amount:4,category:'x'}]);
eq('two identical purchases in one file both kept',dup.added,2);

// real bundle (optional, read locally; prints totals only)
if(real){
  var rv=Core.validateBundle(JSON.parse(read(real)));
  eq('real bundle valid',rv.ok,true);
  if(rv.ok){var rn=Core.netWorth(rv.bundle);out.push('INFO real: '+rv.bundle.accounts.length+' accounts, '+rv.bundle.transactions.length+' txns, net worth '+rn.net.toFixed(2)+', skipped '+rv.skipped);
    out.push('INFO real recurring: '+Core.detectRecurring(Core.filterTxns(rv.bundle.transactions,{months:12})).length+' found');}
}
out.push(fails?('\n'+fails+' FAILED'):'\nALL PASSED');
out.join('\n');
