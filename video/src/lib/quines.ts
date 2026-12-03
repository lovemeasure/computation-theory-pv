// Quines shown in the PV. Sources: scripts/quines/ (run check.sh to verify each prints itself).
export const QUINES: {lang: string; code: string}[] = [
  {lang: "Python", code: "s='s=%r;print(s%%s)';print(s%s)"},
  {lang: "JavaScript", code: "(f=()=>console.log(`(f=${f})()`))()"},
  {lang: "Ruby", code: "s=\"s=%p;puts s%%s\";puts s%s"},
  {lang: "Perl", code: "$s=q($s=q(%s);printf$s,$s;);printf$s,$s;"},
  {lang: "C", code: "main(){char*s=\"main(){char*s=%c%s%c;printf(s,34,s,34);}\";printf(s,34,s,34);}"},
  {lang: "Go", code: "package main;import\"fmt\";func main(){s:=\"package main;import\\\"fmt\\\";func main(){s:=%q;fmt.Printf(s+\\\"\\\\n\\\",s)}\";fmt.Printf(s+\"\\n\",s)}"},
  {lang: "Bash", code: "s='s=\\47%s\\47;printf \"$s\" \"$s\"';printf \"$s\" \"$s\""},
  {lang: "Rust", code: "fn main(){let s=\"fn main(){let s=;print!(\\\"{}{:?}{}\\\",&s[..16],s,&s[16..])}\";print!(\"{}{:?}{}\",&s[..16],s,&s[16..])}"},
  {lang: "Swift", code: "import Foundation;let s=\"import Foundation;let s=%@;print(String(format:s,s.debugDescription))\";print(String(format:s,s.debugDescription))"},
];
