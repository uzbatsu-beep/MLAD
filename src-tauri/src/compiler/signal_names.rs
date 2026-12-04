//! Strict read-only structural inspection of observed name-file layouts.
use serde::Serialize;
use sha2::{Digest,Sha256};

#[derive(Debug,Serialize)]
pub struct NamePosition { pub section:&'static str, pub ordinal:usize, pub line:usize, pub slot:usize, pub label:String }
#[derive(Debug,Serialize)]
pub struct NameFile { pub kind:String, pub source_sha256:String, pub byte_length:usize, pub entries:Vec<NamePosition>, pub native_write_allowed:bool }
pub fn inspect(kind:&str,bytes:&[u8])->Result<NameFile,String>{
    let text=std::str::from_utf8(bytes).map_err(|_|"Неподтверждённая кодировка DAT; импорт отклонён")?;
    let text=text.strip_prefix('\u{feff}').unwrap_or(text);
    // split_terminator preserves empty physical data lines and discards only the final EOL.
    let lines:Vec<_>=text.split_terminator('\n').take(2052).map(|x|x.strip_suffix('\r').unwrap_or(x)).collect();
    let mut entries=Vec::new();
    match kind {
      "IOMNAME.DAT"=>{
        if lines.len()!=1002||lines[0]!="/IOMMAME"||lines[1]!="//NAME" {return Err("IOMNAME: ожидается наблюдавшийся формат /IOMMAME, //NAME и 1000 физических строк".into())}
        for (i,label) in lines[2..].iter().enumerate(){
          if label.len()>512||label.chars().any(char::is_control){return Err(format!("IOMNAME: неподдерживаемая строка {}",i+3))}
          entries.push(NamePosition{section:"//NAME",ordinal:i+1,line:i+3,slot:1,label:label.trim().to_string()});
        }
      }
      "EXIONAME.DAT"=>{
        if lines.len()!=2051||lines[0]!="/EXIONAME"||lines[1]!="//EXIN"||lines[1026]!="//EXOUT"{return Err("EXIONAME: ожидаются две секции по 1024 строки".into())}
        for (section,start) in [("//EXIN",2usize),("//EXOUT",1027usize)]{
          for (i,row) in lines[start..start+1024].iter().enumerate(){
            let fields:Vec<_>=row.split(',').collect();
            if fields.len()!=4||fields.iter().any(|v|v.len()>512||v.chars().any(char::is_control)){return Err(format!("EXIONAME: неверная форма строки {}",start+i+1))}
            for (j,label) in fields.iter().enumerate(){entries.push(NamePosition{section,ordinal:i*4+j+1,line:start+i+1,slot:j+1,label:label.trim().to_string()});}
          }
        }
      }
      _=>return Err("Неизвестный тип DAT".into())
    }
    Ok(NameFile{kind:kind.into(),source_sha256:hex::encode(Sha256::digest(bytes)),byte_length:bytes.len(),entries,native_write_allowed:false})
}
#[cfg(test)]
mod tests{
 use super::*;
 #[test] fn iomname_preserves_empty_slots_and_exact_header(){
  let mut rows=vec!["";1000];rows[0]="first";rows[150]="middle";rows[999]="last";
  let raw=format!("/IOMMAME\r\n//NAME\r\n{}\r\n",rows.join("\r\n"));
  let v=inspect("IOMNAME.DAT",raw.as_bytes()).unwrap();
  assert_eq!(v.entries.len(),1000);assert_eq!(v.entries[1].label,"");assert_eq!(v.entries[150].line,153);assert_eq!(v.entries[999].label,"last");assert!(!v.native_write_allowed);
  assert!(inspect("IOMNAME.DAT",raw.replace("/IOMMAME","/IOMNAME").as_bytes()).is_err());
  assert!(inspect("IOMNAME.DAT",b"/IOMMAME\n//NAME\nshort\n").is_err());
 }
 #[test] fn exioname_preserves_all_four_slots_without_mapping(){
  let raw=format!("/EXIONAME\n//EXIN\n{}//EXOUT\n{}",",,,\n".repeat(1024),",,,\n".repeat(1024));
  let v=inspect("EXIONAME.DAT",raw.as_bytes()).unwrap();assert_eq!(v.entries.len(),8192);assert_eq!(v.entries[4096].line,1028);assert_eq!(v.entries[4096].ordinal,1);assert_eq!(v.entries[8191].ordinal,4096);
  assert!(inspect("EXIONAME.DAT",raw.replacen(",,,","a,b",1).as_bytes()).is_err());
 }
}
