// Catalogue dates may be a year, month or day. No end date does not imply later years.
export function videoYearSpan(row) {
 const parse=value=>/^\d{4}(?:-\d{2}(?:-\d{2})?)?$/.test(value||"")?Number(value.slice(0,4)):null;
 const from=parse(row.date), to=parse(row.dateTo);
 return from===null?null:[from,to!==null&&to>=from?to:from];
}
export function videoYearMatches(row,year) {
 if(!year)return true;
 const span=videoYearSpan(row);
 if(year==="unknown")return span===null;
 return /^\d{4}$/.test(year)&&span!==null&&Number(year)>=span[0]&&Number(year)<=span[1];
}
export function videoYears(rows) {
 const years=new Set();
 for(const row of rows) {
  const span=videoYearSpan(row);
  if(span)for(let y=span[0];y<=span[1];y++)years.add(String(y).padStart(4,"0"));
 }
 return [...years].sort().reverse();
}
