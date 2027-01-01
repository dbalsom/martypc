"use strict";
(() => {
    const byId = id => document.getElementById(id);
    const picker = byId("vhd_input");
    const choose = byId("vhd_choose");
    const clear = byId("vhd_clear");
    const message = byId("vhd_status");
    const title = byId("vhd_name");
    let data, filename, error = "", busy = false, dirty = false;

    function render() {
        if (!elements) return;
        const compatible = state.systems.length && ["ibm5150_xtide", "ibm5160_xtide"].includes(activeSystem().machineConfig);
        const unsupported = !compatible && !!data;
        choose.disabled = !compatible || busy || !state.wasmReady;
        clear.hidden = busy || (!data && !error);
        title.hidden = !filename;
        byId("vhd_choose").textContent = busy ? "Loading…" : "Upload VHD";
        title.textContent = busy ? "Reading…" : filename || (compatible ? "Default hard disk" : "No XT-IDE controller");
        title.title = title.textContent;
        message.classList.toggle("problem", !!error || unsupported);
        message.textContent = error || (unsupported ? "Choose the PC 5150 or XT 5160, or remove the disk." :
            data ? "After shutdown, choose Media → Download VHD to keep changes." :
            compatible ? "Choose a fixed VHD to boot a private copy in this tab." :
            "VHD boot is available on the IBM PC 5150 and XT 5160.");
        elements.startButton.disabled = !state.wasmReady || !state.systems.length || busy || !!error || unsupported || state.emulatorLaunchStarted;
    }
    window.renderBootDisk = render;

    function checkFooter(size, footer) {
        const f = new DataView(footer.buffer);
        if (size < 1024 || size % 512 || String.fromCharCode(...footer.subarray(0, 8)) !== "conectix" ||
            f.getUint32(12) !== 0x10000 || f.getUint32(60) !== 2 || f.getBigUint64(16) !== 0xffffffffffffffffn) {
            throw Error("Choose a fixed .vhd file. Raw, dynamic and VHDX disks are unsupported.");
        }
        const checksum = ~footer.reduce((sum, byte, i) => sum + (i >= 64 && i < 68 ? 0 : byte), 0);
        if ((checksum >>> 0) !== f.getUint32(64) || f.getBigUint64(48) !== BigInt(size - 512)) {
            throw Error("The VHD footer checksum or disk size is incorrect.");
        }
        const c = f.getUint16(56), h = f.getUint8(58), s = f.getUint8(59);
        if (!elements.startButton.dataset.xtideFormats.split(" ").includes([c, h, s].join("/"))) {
            throw Error("Unsupported XT-IDE geometry " + [c,h,s].join("/") + ".");
        }
        if (c * h * s * 512 > size - 512 || size > 560 * 1024 * 1024) {
            throw Error("Disk size does not fit the supported XT-IDE geometry.");
        }
    }
    choose.onclick = () => picker.click();
    clear.onclick = () => {
        data = filename = undefined;
        error = "";
        render();
    };
    picker.onchange = async () => {
        const file = picker.files[0];
        if (!file || busy) return;
        picker.value = "";
        busy = true;
        data = filename = undefined;
        error = "";
        render();
        try {
            checkFooter(file.size, new Uint8Array(await file.slice(-512).arrayBuffer()));
            data = new Uint8Array(await file.arrayBuffer());
            filename = file.name;
        } catch (err) {
            error = err.message || "Could not read this disk.";
        } finally {
            busy = false;
            render();
        }
    };
    window.martyBootBytes = () => data;
    window.martyBootName = () => filename;
    window.martyDiskWrite = (offset, bytes) => {
        data.set(bytes, offset);
        dirty = true;
    };
    window.martyDownloadDisk = () => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([data], {type: "application/octet-stream"}));
        a.download = filename.replace(/\.vhd$/i, "") + "-saved.vhd";
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 60000);
        dirty = false;
    };
    window.addEventListener("beforeunload", e => {
        if (dirty) {
            e.preventDefault();
            e.returnValue = true;
        }
    });
    render();
})();
