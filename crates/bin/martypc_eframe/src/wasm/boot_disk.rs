// One private, writable XT-IDE boot disk per browser tab. The JS side keeps
// the selected bytes for download, updated synchronously on successful writes.
use std::io::{self, Cursor, Read, Seek, SeekFrom, Write};
use marty_core::{devices::hdc::at_formats::AtFormats, vhd::VirtualHardDisk};
use wasm_bindgen::prelude::*;
use web_sys::js_sys::Uint8Array;

#[wasm_bindgen]
extern "C" {
    #[wasm_bindgen(js_namespace = window, js_name = martyBootBytes)]
    fn boot_bytes() -> Option<Uint8Array>;
    #[wasm_bindgen(js_namespace = window, js_name = martyBootName)]
    fn boot_name() -> String;
    #[wasm_bindgen(js_namespace = window, js_name = martyDiskWrite)]
    fn disk_write(offset: u32, data: &[u8]);
    #[wasm_bindgen(js_namespace = window, js_name = martyDownloadDisk)]
    pub fn download();
}

/// Share the emulator's actual format table with the launcher before enabling Start.
pub fn geometries() -> String {
    AtFormats::vec()
        .iter()
        .map(|fmt| {
            let g = &fmt.geometry;
            format!("{}/{}/{}", g.c(), g.h(), g.s())
        })
        .collect::<Vec<_>>()
        .join(" ")
}

struct BootDisk(Cursor<Vec<u8>>);

impl Read for BootDisk {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        self.0.read(buf)
    }
}
impl Seek for BootDisk {
    fn seek(&mut self, from: SeekFrom) -> io::Result<u64> {
        self.0.seek(from)
    }
}
impl Write for BootDisk {
    fn write(&mut self, buf: &[u8]) -> io::Result<usize> {
        let offset = self.0.position();
        if offset.saturating_add(buf.len() as u64) > self.0.get_ref().len().saturating_sub(512) as u64 {
            return Err(io::ErrorKind::InvalidInput.into());
        }
        let n = self.0.write(buf)?;
        disk_write(offset as u32, &buf[..n]);
        Ok(n)
    }
    fn flush(&mut self) -> io::Result<()> {
        Ok(())
    }
}

pub fn selected() -> anyhow::Result<Option<(String, VirtualHardDisk)>> {
    let Some(data) = boot_bytes() else {
        return Ok(None);
    };
    let disk = BootDisk(Cursor::new(data.to_vec()));
    Ok(Some((boot_name(), VirtualHardDisk::parse(Box::new(disk), false)?)))
}
