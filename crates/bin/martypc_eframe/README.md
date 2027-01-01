# martypc_eframe

This is a front-end for MartyPC based on [eframe](https://github.com/emilk/egui/tree/master/crates/eframe).

This is the current front-end receiving most of my development effort. 

It can be compiled for native or wasm-unknown-unknown targets. If you install [trunk](https://trunkrs.dev/) you can 
serve the wasm build locally using `trunk serve --config Trunk.toml` from this directory, or use the included `serve.bat` 
if you are on Windows.

## Local hard disks in Web Edition

Select the IBM PC 5150 or XT 5160 with XT-IDE and use **Upload VHD** to open
a fixed VHD from your computer. The disk stays in this browser tab. A local
selection replaces the configured first hard disk for that launch. Clear the
selection to restore the normal startup configuration.

Shut down the guest to flush its filesystem, then choose **Media → Download VHD**
to save the modified copy. Reloading the tab loses unsaved changes. Raw images,
dynamic VHDs and VHDX are unsupported.

To check a build, try a truncated disk and confirm that Start is disabled.
Clear the error, open a supported disk, create a file in the guest and shut
down. Download and boot the copy. Check that the file appears only in the copy.
