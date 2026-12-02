//! Read-only, snapshot-bound projection for the continuous viewer.
//! No new grammar, runtime semantics, native writer or source transformation.
use super::{SourceIdentity, semantic, lossless, advanced_source};
use serde::Serialize;

const DISPLAY_CHARS: usize = 4096;
const MAX_LINES: usize = 200_000;

#[derive(Debug, Serialize)]
pub(crate) struct ViewerLine {
    line: usize,
    syntax_class: lossless::SyntaxClass,
    body_span: lossless::ByteSpan,
    text: String,
    text_truncated: bool,
    mnemonic: Option<String>,
    operands: Vec<String>,
    operand_kinds: Vec<lossless::OperandKind>,
}

#[derive(Debug, Serialize)]
pub(crate) struct ViewerSnapshot {
    schema_version: u32,
    identity: SourceIdentity,
    lines: Vec<ViewerLine>,
    nodes: Vec<semantic::ExprNode>,
    rungs: Vec<semantic::SemanticRung>,
    blocks: Vec<advanced_source::SourceBlock>,
    blocks_truncated: bool,
    unsupported_segments: usize,
    analysis_complete: bool,
    native_write_allowed: bool,
}

pub(crate) fn build(doc: &lossless::LosslessDocument, expected_sha256: &str) -> Result<ViewerSnapshot, String> {
    if doc.source_sha256 != expected_sha256 {
        return Err("Файл изменился после открытия. Откройте его повторно.".into());
    }
    if doc.lines.len() > MAX_LINES {
        return Err("Превышен ресурсный предел рабочего поля".into());
    }
    let analysis = semantic::analyze(doc);
    let advanced = advanced_source::inspect_with_limit(doc, MAX_LINES);
    let lines = doc.lines.iter().map(|l| {
        let display = String::from_utf8_lossy(&doc.original_bytes()[l.body_span.start..l.body_span.end]);
        let mut chars = display.chars();
        let text: String = chars.by_ref().take(DISPLAY_CHARS).collect();
        let text_truncated = chars.next().is_some();
        let inst = match &l.kind {
            lossless::LineKind::Instruction(inst) => Some(inst),
            lossless::LineKind::TypedCandidate { instruction, .. } => Some(instruction),
            _ => None,
        };
        ViewerLine {
            line: l.number,
            syntax_class: lossless::SyntaxClass::of(&l.kind),
            body_span: l.body_span,
            text, text_truncated,
            mnemonic: inst.map(|i| i.mnemonic.clone()),
            // Avoid another copy of a potentially huge invalid operand.
            operands: inst.filter(|i|i.syntax_valid).map(|i|i.operands.iter()
                .map(|o|o.spelling.chars().take(256).collect()).collect()).unwrap_or_default(),
            operand_kinds: inst.filter(|i|i.syntax_valid).map(|i|i.operands.iter()
                .map(|o|o.kind.clone()).collect()).unwrap_or_default(),
        }
    }).collect();
    Ok(ViewerSnapshot {
        schema_version: 1,
        identity: SourceIdentity::from_document(doc),
        lines, nodes: analysis.nodes, rungs: analysis.rungs,
        blocks: advanced.blocks, blocks_truncated: advanced.blocks_truncated,
        unsupported_segments: analysis.unsupported_segments,
        analysis_complete: analysis.subset_analysis_complete,
        native_write_allowed: false,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::compiler::memory::ControllerFamily;
    #[test]
    fn full_projection_exceeds_old_rung_and_ast_preview_limits() {
        let mut raw = "STR #70010\nAND #70011\nOUT #70020\n".repeat(2100);
        raw.push_str("END\n");
        let doc = lossless::parse_document(raw.into_bytes(), ControllerFamily::YRC1000);
        let v = build(&doc, &doc.source_sha256).unwrap();
        assert_eq!(v.rungs.len(), 2100);
        assert!(v.nodes.len() > 4096);
        assert_eq!(v.rungs.last().unwrap().output_line, 6300);
        assert_eq!(v.lines.len(), 6301);
        assert!(!v.native_write_allowed);
        assert!(build(&doc, &"0".repeat(64)).is_err());
    }
    #[test]
    fn physical_lines_and_typed_unknown_post_end_are_preserved() {
        let raw = b"STR #70010\r\nOUT #70020\nADD M007,M150,M150\nBMOX M000,M010\nEND\n//ALARM1\nSTR #70011\n";
        let doc = lossless::parse_document(raw.to_vec(), ControllerFamily::YRC1000);
        let v = build(&doc, &doc.source_sha256).unwrap();
        assert_eq!(v.rungs.len(), 1);
        assert_eq!(v.lines.len(), 7);
        assert_eq!(v.lines[2].mnemonic.as_deref(), Some("ADD"));
        assert_eq!(v.lines[2].operand_kinds, vec![lossless::OperandKind::MRegister; 3]);
        assert_eq!(v.lines[2].syntax_class, lossless::SyntaxClass::TypedCandidate);
        assert_eq!(v.lines[3].text, "BMOX M000,M010");
        for line in &v.lines {
            assert_eq!(line.text.as_bytes(), &raw[line.body_span.start..line.body_span.end]);
        }
        assert!(v.lines[6].mnemonic.is_none());
        assert!(!v.native_write_allowed);
    }
    #[test]
    fn advanced_source_view_is_not_limited_by_draft_block_count() {
        let mut raw = "GSTR #70010\nGOUT #70020\n".repeat(150);
        raw.push_str("END\n");
        let doc = lossless::parse_document(raw.into_bytes(), ControllerFamily::YRC1000);
        let v = build(&doc, &doc.source_sha256).unwrap();
        assert_eq!(v.blocks.len(), 150);
        assert!(!v.blocks_truncated);
        assert!(advanced_source::inspect(&doc).blocks_truncated);
    }
    #[test]
    fn long_display_line_is_explicitly_truncated() {
        let doc = lossless::parse_document(format!("//{}\n", "X".repeat(5000)).into_bytes(), ControllerFamily::YRC1000);
        let v = build(&doc, &doc.source_sha256).unwrap();
        assert!(v.lines[0].text_truncated);
        assert_eq!(v.lines[0].text.chars().count(), DISPLAY_CHARS);
        assert_eq!(v.lines[0].body_span.end, 5002);
    }
}
