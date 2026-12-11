#target illustrator

/*
========================================================
PACK & EXPORT FOR CONTRIBUTOR
by @beamebeam
========================================================
Tab 1 - Editor    : Add Offsetpath (per selected object)
Tab 2 - Packing   : Single Pack / Bundle Pack
Tab 3 - Exporting : PNG / JPG / SVG / EPS
Every packed document is RGB.
========================================================
*/

(function () {

    var TITLE          = "Pack & Export for Contributor";
    var AB_GAP         = 200;   // jarak antar artboard (px)
    var BUNDLE_AB_COLS = 5;     // jumlah artboard per baris pada Bundle Pack
    var MAX_AB_SIDE    = 16383; // batas sisi artboard Illustrator (px)
    var MAX_RASTER_PCT = 776;   // batas skala export raster Illustrator (%)

    // =====================================================
    // PLATFORM RULES  (edit angka di sini jika aturan platform berubah)
    // fmt      : EPS / JPG / PNG / SVG
    // folder   : nama folder platform di dalam [nama] (huruf besar)
    // subFolder: nama folder output di dalam folder platform (default: fmt)
    // minMP/maxMP : batas megapiksel (lebar x tinggi, px)
    // minMB/maxMB/maxKB : batas ukuran file
    // bbox     : MP dihitung dari bounding box karya, bukan artboard
    // transparent : PNG wajib transparan
    // sidePx   : sisi terpanjang dipaksa ke ukuran ini (SVG)
    // minSide/maxSide : batas sisi terpanjang (px)
    // minEachSide/maxEachSide : batas TIAAP sisi (px), dipakai Magnific JPG
    // pairFolder : output [nama]_[n].eps + .jpg di dalam folder [nama]_[n]
    // minDPI   : DPI minimum (diterapkan lewat skala export, 72 px = 100%)
    // =====================================================

    // Spesifikasi PNG MiriCanvas dipakai dua kali: output utama & fallback dari SVG.
    var miriPngSpec = { fmt: "PNG", minDPI: 120, minSide: 1500, maxSide: 9800, maxMB: 50, subFolder: "PNG" };
    var previewJpgSpec = { fmt: "JPG", subFolder: "Preview" };
    var plainSvgSpec = { fmt: "SVG", subFolder: "SVG" };

    var PLATFORMS = [
        { key: "magnific", name: "Magnific", folder: "MAGNIFIC",
          tip: "EPS (0.5–80 MB, RGB) + JPG Preview (2,000–10,000 px per side).",
          outputs: [
            { fmt: "EPS", minMB: 0.5, maxMB: 80, pairFolder: true },
            { fmt: "JPG", minEachSide: 2000, maxEachSide: 10000, pairFolder: true }
          ] },
        { key: "shutterstock", name: "Shutterstock", folder: "SHUTTERSTOCK",
          tip: "EPS (4–25 MP, max. 100 MB) + JPG Preview (min. 4 MP, max. 50 MB).",
          outputs: [
            { fmt: "EPS", minMP: 4, maxMP: 25, maxMB: 100, bbox: true, subFolder: "EPS" },
            { fmt: "JPG", minMP: 4, maxMB: 50, subFolder: "Preview" }
          ] },
        { key: "adobestock", name: "Adobe Stock", folder: "ADOBE_STOCK",
          tip: "EPS (15–65 MP, max. 45 MB) + SVG + JPG Preview.",
          outputs: [
            { fmt: "EPS", minMP: 15, maxMP: 65, maxMB: 45, subFolder: "EPS" },
            plainSvgSpec,
            previewJpgSpec
          ] },
        { key: "vecteezy", name: "Vecteezy", folder: "VECTEEZY",
          tip: "EPS (4–25 MP, max. 50 MB) + JPG Preview (min. 4 MP, max. 50 MB).",
          outputs: [
            { fmt: "EPS", minMP: 4, maxMP: 25, maxMB: 50, subFolder: "EPS" },
            { fmt: "JPG", minMP: 4, maxMB: 50, subFolder: "Preview" }
          ] },
        { key: "miricanvas", name: "MiriCanvas", folder: "MIRICANVAS",
          tip: "SVG (6,000 px, max. 150 KB) + PNG (120 DPI, 1,500–9,800 px, max. 50 MB) + JPG Preview.",
          outputs: [
            { fmt: "SVG", sidePx: 6000, maxKB: 150, svgRule: true, fallbackSpec: miriPngSpec, subFolder: "Vector" },
            miriPngSpec,
            previewJpgSpec
          ] },
        { key: "canva", name: "Canva", folder: "CANVA",
          tip: "SVG + PNG + JPG Preview (artboard size).",
          outputs: [
            plainSvgSpec,
            { fmt: "PNG", subFolder: "PNG" },
            previewJpgSpec
          ] }
    ];

    // =====================================================
    // OUTPUT FOLDER
    // Dipilih sekali di tab Exporting, lalu dipakai lagi untuk export
    // berikutnya (juga tersimpan di userData agar tetap diingat).
    // =====================================================
    var FOLDER_PREFS = null;
    try { FOLDER_PREFS = new File(Folder.userData + "/beamebeam_pack_export_folder.txt"); } catch (e0) {}
    var outputFolder = null;

    function loadOutputFolder() {
        try {
            if (!FOLDER_PREFS || !FOLDER_PREFS.exists) return null;
            FOLDER_PREFS.open("r");
            var p = String(FOLDER_PREFS.readln() || "").replace(/^\s+|\s+$/g, "");
            FOLDER_PREFS.close();
            if (!p) return null;
            var f = new Folder(p);
            return f.exists ? f : null;
        } catch (e) {
            try { if (FOLDER_PREFS && FOLDER_PREFS.opened) FOLDER_PREFS.close(); } catch (e2) {}
            return null;
        }
    }

    function saveOutputFolder(f) {
        try {
            if (!FOLDER_PREFS) return;
            FOLDER_PREFS.open("w");
            FOLDER_PREFS.write(f.fsName);
            FOLDER_PREFS.close();
        } catch (e) {
            try { if (FOLDER_PREFS && FOLDER_PREFS.opened) FOLDER_PREFS.close(); } catch (e2) {}
        }
    }

    function setOutputFolder(f) {
        if (!f || !f.exists) return false;
        outputFolder = f;
        saveOutputFolder(f);
        try {
            if (typeof etOutputFolder !== "undefined" && etOutputFolder) {
                etOutputFolder.text = f.fsName;
                etOutputFolder.helpTip = f.fsName;
            }
        } catch (e) {}
        return true;
    }

    if (app.documents.length === 0) {
        alert("Open a document and select a group or element first.");
        return;
    }

    var sourceDoc = app.activeDocument;
    var itemsDoc = sourceDoc;

    function collectSelection(doc) {
        var out = [];
        try {
            var sel = doc.selection;
            if (sel && sel.typename !== "TextRange" && sel.length) {
                for (var s = 0; s < sel.length; s++) {
                    if (sel[s] && sel[s].typename) out.push(sel[s]);
                }
            }
        } catch (e) {}
        return out;
    }

    function docIsOpen(doc) {
        try {
            for (var i = 0; i < app.documents.length; i++) {
                if (app.documents[i] === doc) return true;
            }
        } catch (e) {}
        return false;
    }

    // Ambil seleksi awal (elemen yang akan dipack)
    var items = collectSelection(sourceDoc);

    // Sinkronkan sumber packing dengan dokumen yang sedang aktif saat tombol ditekan.
    // Mencegah packing memakai elemen dari dokumen lama saat user sudah berpindah dokumen.
    function syncPackSource() {
        var d = app.activeDocument;
        if (!d) throw new Error("No active document.");
        if (!docIsOpen(itemsDoc)) {
            itemsDoc = d;
        } else if (itemsDoc !== d) {
            var useCurrent = confirm(
                "The active document changed since the script was opened.\n\n" +
                "OK     : use the active document (" + d.name + ")\n" +
                "Cancel : keep the original document (" + itemsDoc.name + ")"
            );
            if (useCurrent) itemsDoc = d;
        }
        try { app.activeDocument = itemsDoc; } catch (eAct) {}
        items = collectSelection(itemsDoc);
        if (typeof lblEditFound !== "undefined" && lblEditFound) {
            lblEditFound.text = "Elements Found: " + items.length + " Elements";
        }
        if (typeof lblFound !== "undefined" && lblFound) {
            lblFound.text = "Elements Found: " + items.length + " Elements";
        }
        if (typeof btnPack !== "undefined" && btnPack) {
            btnPack.enabled = items.length > 0;
        }
        if (items.length === 0) throw new Error("No elements selected in document '" + itemsDoc.name + "'.");
    }

    // =====================================================
    // UI
    // =====================================================
    var win = new Window("dialog", TITLE);
    win.orientation = "column";
    win.alignChildren = ["fill", "top"];
    win.spacing = 12;
    win.margins = 18;

    // Padding kecil pengganti garis pemisah (tidak terlihat).
    function addSpacer(parent, height) {
        var gap = parent.add("group");
        gap.alignment = ["fill", "top"];
        gap.margins = 0;
        gap.preferredSize.height = height === undefined ? 2 : height;
        try { gap.minimumSize.height = gap.preferredSize.height; } catch (eMin) {}
        try { gap.maximumSize.height = gap.preferredSize.height; } catch (eMax) {}
        return gap;
    }

    var tabs = win.add("tabbedpanel");
    tabs.alignChildren = ["fill", "fill"];
    var tabEdit = tabs.add("tab", undefined, "Editor");
    var tabPack = tabs.add("tab", undefined, "Packing");
    var tabExp  = tabs.add("tab", undefined, "Exporting");

    // -----------------------------------------------------
    // TAB 1 : EDITOR
    // 8 container, 2 kolom. Container 1 = Add Offset, sisanya placeholder.
    // -----------------------------------------------------
    tabEdit.orientation = "column";
    tabEdit.alignChildren = ["fill", "top"];
    tabEdit.spacing = 10;
    tabEdit.margins = 15;

    var headerEdit = tabEdit.add("panel");
    headerEdit.orientation = "column";
    headerEdit.alignChildren = ["fill", "center"];
    headerEdit.margins = 10;

    var lblEditFound = headerEdit.add("statictext", undefined, "Elements Found: " + items.length + " Elements");
    lblEditFound.alignment = ["fill", "top"];
    lblEditFound.justify = "center";

    var editGrid = tabEdit.add("group");
    editGrid.orientation = "column";
    editGrid.alignChildren = ["fill", "top"];
    editGrid.spacing = 10;

    function addEditorRow() {
        var r = editGrid.add("group");
        r.orientation = "row";
        r.alignChildren = ["fill", "fill"];
        r.spacing = 10;
        return r;
    }

    function addEditorPanel(row, title) {
        var p = row.add("panel", undefined, title);
        p.orientation = "column";
        p.alignChildren = ["left", "top"];
        p.spacing = 8;
        p.margins = 12;
        p.preferredSize.width = 260;
        p.alignment = ["fill", "top"];
        return p;
    }

    var editRows = [addEditorRow(), addEditorRow(), addEditorRow(), addEditorRow()];

    // Container 1 : Add Offset (same flow as Batch-Group-Offset-Tool)
    var pnlEditOffset = addEditorPanel(editRows[0], "Add Offset");

    var eAddOffset = pnlEditOffset.add("checkbox", undefined, "Add Offsetpath");
    eAddOffset.value = false;
    eAddOffset.helpTip = "Select objects in the document first. Each selected object is processed separately (Unite -> Offset Path -> Expand) and the result is placed behind its source object.";

    var eRowOffset = pnlEditOffset.add("group");
    eRowOffset.spacing = 8;
    eRowOffset.add("statictext", undefined, "Offset:").preferredSize.width = 55;
    var eOffset = eRowOffset.add("edittext", undefined, "10"); eOffset.characters = 4;
    eRowOffset.add("statictext", undefined, "pt");

    var eRowOffsetHex = pnlEditOffset.add("group");
    eRowOffsetHex.spacing = 8;
    eRowOffsetHex.add("statictext", undefined, "Fill HEX:").preferredSize.width = 55;
    var eOffsetColor = eRowOffsetHex.add("edittext", undefined, "FFFFFF"); eOffsetColor.characters = 7;
    eOffsetColor.helpTip = "Solid color for the offset result. 6-digit HEX, for example FFFFFF or #FFFFFF (white).";

    function updateEditorOffsetState() {
        var on = eAddOffset.value;
        eOffset.enabled = on;
        eOffsetColor.enabled = on;
    }
    eAddOffset.onClick = updateEditorOffsetState;
    updateEditorOffsetState();

    // Containers 2 - 8 : placeholders
    for (var ec = 2; ec <= 8; ec++) {
        addEditorPanel(editRows[Math.floor((ec - 1) / 2)], "Soon Update");
    }

    var rowEditBtns = tabEdit.add("group");
    rowEditBtns.alignment = ["right", "top"];
    var btnEditPreview  = rowEditBtns.add("button", undefined, "Preview");
    var btnEditGenerate = rowEditBtns.add("button", undefined, "Generate");

    // State preview Editor. Harus sudah ada sebelum win.show() karena handler
    // tombol berjalan saat dialog masih terbuka.
    var editorPreviewItems = [];
    var editorPreviewOriginals = [];
    var editorPreviewDoc = null;

    // -----------------------------------------------------
    // TAB 2 : PACKING
    // -----------------------------------------------------
    tabPack.orientation = "column";
    tabPack.alignChildren = ["fill", "top"];
    tabPack.spacing = 10;
    tabPack.margins = 15;

    var headerPack = tabPack.add("panel");
    headerPack.orientation = "column";
    headerPack.alignChildren = ["fill", "center"];
    headerPack.margins = 10;

    var lblFound = headerPack.add("statictext", undefined, "Elements Found: " + items.length + " Elements");
    lblFound.alignment = ["fill", "top"];
    lblFound.justify = "center";

    var modeGroup = tabPack.add("group");
    modeGroup.alignChildren = ["fill", "center"];
    modeGroup.spacing = 8;
    modeGroup.add("statictext", undefined, "Select Mode:").preferredSize.width = 110;
    var modeDrop = modeGroup.add("dropdownlist", undefined, ["Single Pack", "Bundle Pack"]);
    modeDrop.selection = 0;
    modeDrop.alignment = ["fill", "center"];
    modeDrop.preferredSize.width = 442;

    // Preset sizes. Group labels ("── ... ──") are visual separators only.
    var PRESET_ENTRIES = [
        { sep: "SQUARE" },
        { label: "Square Icon [512x512 px]", w: 512, h: 512 },
        { label: "Square Icon [1024x1024 px]", w: 1024, h: 1024 },
        { label: "Square Icon [1350x1350 px]", w: 1350, h: 1350 },
        { label: "Square Icon [2048x2048 px]", w: 2048, h: 2048 },
        { label: "Square Icon [3000x3000 px]", w: 3000, h: 3000 },
        { label: "Square Icon [4000x4000 px]", w: 4000, h: 4000 },
        { sep: "BUNDLE" },
        { label: "Bundle HD [1920x1080 px]", w: 1920, h: 1080 },
        { label: "Bundle Landscape [3000x2000 px]", w: 3000, h: 2000 }
    ];
    var DEFAULT_PRESET_LABEL = "Square Icon [1350x1350 px]";

    function presetEntryByLabel(label) {
        for (var i = 0; i < PRESET_ENTRIES.length; i++) {
            if (PRESET_ENTRIES[i].sep) continue;
            if (PRESET_ENTRIES[i].label === label) return PRESET_ENTRIES[i];
        }
        return null;
    }

    var presetLabels = [];
    for (var psi = 0; psi < PRESET_ENTRIES.length; psi++) {
        var presetEntry = PRESET_ENTRIES[psi];
        presetLabels.push(presetEntry.sep ? ("── " + presetEntry.sep + " ──") : presetEntry.label);
    }

    var rowPresetSize = tabPack.add("group");
    rowPresetSize.alignChildren = ["fill", "center"];
    rowPresetSize.spacing = 8;
    rowPresetSize.add("statictext", undefined, "Size Preset:").preferredSize.width = 110;
    var sizePresetDrop = rowPresetSize.add("dropdownlist", undefined, presetLabels);
    // Older Illustrator builds ignore the array argument, so fill the items manually if needed.
    if (!sizePresetDrop.items || sizePresetDrop.items.length !== presetLabels.length) {
        try { sizePresetDrop.removeAll(); } catch (ePre) {}
        for (var pxi = 0; pxi < presetLabels.length; pxi++) {
            sizePresetDrop.add("item", undefined, presetLabels[pxi]);
        }
    }
    sizePresetDrop.alignment = ["fill", "center"];
    sizePresetDrop.preferredSize.width = 442;
    sizePresetDrop.helpTip = "The preset only fills the artboard size. The size can also be typed directly in the Artboard Size fields.";

    var lastPresetIndex = -1;
    function findPresetIndex(label) {
        for (var i = 0; i < sizePresetDrop.items.length; i++) {
            if (String(sizePresetDrop.items[i].text) === label) return i;
        }
        return -1;
    }
    lastPresetIndex = findPresetIndex(DEFAULT_PRESET_LABEL);
    if (lastPresetIndex >= 0) sizePresetDrop.selection = lastPresetIndex;

    var stack = tabPack.add("group");
    stack.orientation = "stack";
    stack.alignChildren = ["fill", "top"];

    // --- Single Pack ---
    var pnlSingle = stack.add("panel", undefined, "Single Pack Settings");
    pnlSingle.orientation = "column";
    pnlSingle.alignChildren = "left";
    pnlSingle.spacing = 10;
    pnlSingle.margins = 15;

    var rowS1 = pnlSingle.add("group");
    rowS1.spacing = 8;
    rowS1.add("statictext", undefined, "Artboard Size:").preferredSize.width = 110;
    var sW = rowS1.add("edittext", undefined, "1350"); sW.characters = 5;
    rowS1.add("statictext", undefined, "x");
    var sH = rowS1.add("edittext", undefined, "1350"); sH.characters = 5;
    rowS1.add("statictext", undefined, "px");

    var rowS2 = pnlSingle.add("group");
    rowS2.spacing = 8;
    rowS2.add("statictext", undefined, "Artboard Columns:").preferredSize.width = 110;
    var sCols = rowS2.add("edittext", undefined, "5"); sCols.characters = 4;
    rowS2.add("statictext", undefined, "Padding:").preferredSize.width = 55;
    var sPadding = rowS2.add("edittext", undefined, "50"); sPadding.characters = 4;
    rowS2.add("statictext", undefined, "px");

    addSpacer(pnlSingle);

    var rowS3 = pnlSingle.add("group");
    rowS3.spacing = 8;
    var sScale = rowS3.add("checkbox", undefined, "Scale to Fit"); sScale.value = true;

    // --- Bundle Pack ---
    var pnlBundle = stack.add("panel", undefined, "Bundle Pack Settings");
    pnlBundle.orientation = "column";
    pnlBundle.alignChildren = "left";
    pnlBundle.spacing = 10;
    pnlBundle.margins = 15;
    pnlBundle.visible = false;

    var rowB1 = pnlBundle.add("group");
    rowB1.spacing = 8;
    rowB1.add("statictext", undefined, "Artboard Size:").preferredSize.width = 110;
    var bW = rowB1.add("edittext", undefined, "1920"); bW.characters = 5;
    rowB1.add("statictext", undefined, "x");
    var bH = rowB1.add("edittext", undefined, "1080"); bH.characters = 5;
    rowB1.add("statictext", undefined, "px");

    var rowB2 = pnlBundle.add("group");
    rowB2.spacing = 8;
    rowB2.add("statictext", undefined, "Grid Columns:").preferredSize.width = 110;
    var bCols = rowB2.add("edittext", undefined, "5"); bCols.characters = 4;
    rowB2.add("statictext", undefined, "Rows:").preferredSize.width = 42;
    var bRows = rowB2.add("edittext", undefined, "2"); bRows.characters = 4;
    rowB2.add("statictext", undefined, "Padding:").preferredSize.width = 55;
    var bPadding = rowB2.add("edittext", undefined, "50"); bPadding.characters = 4;
    rowB2.add("statictext", undefined, "px");

    addSpacer(pnlBundle);

    var rowB3 = pnlBundle.add("group");
    rowB3.spacing = 8;
    var bScale = rowB3.add("checkbox", undefined, "Scale to Fit (per cell)"); bScale.value = true;

    function applySizePreset() {
        var sel = sizePresetDrop.selection;
        if (!sel) return;
        var p = presetEntryByLabel(String(sel.text));
        if (!p) return;
        // Preset hanya mengisi ukuran; kolom, padding, dan row tetap sesuai input user.
        sW.text = String(p.w);
        sH.text = String(p.h);
        bW.text = String(p.w);
        bH.text = String(p.h);
    }

    sizePresetDrop.onChange = function () {
        var sel = sizePresetDrop.selection;
        // A group label ("── ... ──") is not a preset: restore the previous choice.
        if (!sel || !presetEntryByLabel(String(sel.text))) {
            if (lastPresetIndex >= 0) sizePresetDrop.selection = lastPresetIndex;
            return;
        }
        lastPresetIndex = sel.index;
        applySizePreset();
        win.layout.layout(true);
    };

    modeDrop.onChange = function () {
        pnlSingle.visible = (modeDrop.selection.index === 0);
        pnlBundle.visible = (modeDrop.selection.index === 1);
        win.layout.layout(true);
    };

    // --- Opsi umum (Single & Bundle) ---
    var pnlOpt = tabPack.add("panel", undefined, "Options");
    pnlOpt.orientation = "column";
    pnlOpt.alignChildren = "left";
    pnlOpt.spacing = 10;
    pnlOpt.margins = 15;

    var rowBg = pnlOpt.add("group");
    rowBg.spacing = 8;
    rowBg.add("statictext", undefined, "Background:").preferredSize.width = 72;
    var bgDrop = rowBg.add("dropdownlist", undefined, ["None", "White", "Black", "Auto Tint (dominant color)", "Choose Color"]);
    bgDrop.selection = 0;
    bgDrop.preferredSize.width = 180;
    var lblBgHex = rowBg.add("statictext", undefined, "HEX:");
    lblBgHex.preferredSize.width = 34;
    var etBgHex = rowBg.add("edittext", undefined, "FFFFFF");
    etBgHex.characters = 7;
    etBgHex.helpTip = "Background color. 6-digit HEX, for example FFFFFF or #FFFFFF.";

    var rowTint = pnlOpt.add("group");
    rowTint.spacing = 8;
    var lblTint = rowTint.add("statictext", undefined, "Tint Strength:");
    lblTint.preferredSize.width = 110;
    var tintSlider = rowTint.add("slider", undefined, 20, 10, 50);
    tintSlider.preferredSize.width = 150;
    var lblTintVal = rowTint.add("statictext", undefined, "20%");
    lblTintVal.characters = 5;
    tintSlider.onChanging = function () { lblTintVal.text = Math.round(tintSlider.value) + "%"; };
    tintSlider.onChange   = tintSlider.onChanging;

    function updateBgState() {
        var tintOn = (bgDrop.selection && bgDrop.selection.index === 3);
        var hexOn = (bgDrop.selection && bgDrop.selection.index === 4);
        tintSlider.enabled = tintOn;
        lblTint.enabled = tintOn;
        lblTintVal.enabled = tintOn;
        lblBgHex.visible = hexOn;
        etBgHex.visible = hexOn;
        etBgHex.enabled = true;
        if (win.visible) {
            try { win.layout.layout(true); } catch (eL) {}
        }
    }
    bgDrop.onChange = updateBgState;
    updateBgState();

    addSpacer(pnlOpt);

    var rowSort = pnlOpt.add("group");
    rowSort.spacing = 8;
    rowSort.add("statictext", undefined, "Sort Order:").preferredSize.width = 72;
    var sortDrop = rowSort.add("dropdownlist", undefined, [
        "Selection order (no sort)",
        "Left to Right (row by row)",
        "Right to Left (row by row)",
        "Top to Bottom (column from left)",
        "Top to Bottom (column from right)"
    ]);
    sortDrop.selection = 1;
    sortDrop.preferredSize.width = 220;

    addSpacer(pnlOpt);

    var rowEmbed = pnlOpt.add("group");
    rowEmbed.spacing = 10;

    var cbEmbedFont = rowEmbed.add("checkbox", undefined, "Embed Font");
    cbEmbedFont.value = false;
    cbEmbedFont.helpTip = "Embed fonts when exporting EPS and saving .AI. SVG always converts text to outlines.";

    var cbEmbedStroke = rowEmbed.add("checkbox", undefined, "Embed Stroke");
    cbEmbedStroke.value = false;
    cbEmbedStroke.helpTip = "Convert strokes in the packed artwork to vector outlines. Runs after Scale Stroke.";

    var cbScaleStroke = rowEmbed.add("checkbox", undefined, "Scale Stroke");
    cbScaleStroke.value = true;
    cbScaleStroke.helpTip = "Scale stroke weight and pattern strokes together with Scale to Fit. Runs before Embed Stroke.";

    var rowPackBtns = tabPack.add("group");
    rowPackBtns.alignment = ["right", "top"];
    var btnPack = rowPackBtns.add("button", undefined, "Generate Pack");
    btnPack.enabled = (items.length > 0);

    // -----------------------------------------------------
    // TAB 3 : EXPORTING
    // -----------------------------------------------------
    tabExp.orientation = "column";
    tabExp.alignChildren = ["fill", "top"];
    tabExp.spacing = 10;
    tabExp.margins = 15;

    var headerExp = tabExp.add("panel");
    headerExp.orientation = "column";
    headerExp.alignChildren = ["fill", "center"];
    headerExp.margins = 10;

    var lblTarget = headerExp.add("statictext", undefined, "Target: -");
    lblTarget.alignment = ["fill", "top"];
    lblTarget.justify = "center";

    var folderGrp = tabExp.add("group");
    folderGrp.alignChildren = ["fill", "center"];
    folderGrp.spacing = 8;
    folderGrp.add("statictext", undefined, "Output Folder:").preferredSize.width = 90;
    var etOutputFolder = folderGrp.add("edittext", undefined, "Not set (prompted during export)", { readonly: true });
    etOutputFolder.alignment = ["fill", "center"];
    etOutputFolder.characters = 40;
    var btnChooseRoot = folderGrp.add("button", undefined, "Choose...");

    var nameGrp = tabExp.add("group");
    nameGrp.spacing = 8;
    nameGrp.add("statictext", undefined, "Save as Name:").preferredSize.width = 90;
    var etName = nameGrp.add("edittext", undefined, sourceDoc.name.replace(/\.[^\.]+$/, ""));
    etName.alignment = ["fill", "center"];

    // --- Platform Preset ---
    var pnlPreset = tabExp.add("panel", undefined, "Platform Preset");
    pnlPreset.orientation = "column";
    pnlPreset.alignChildren = ["fill", "top"];
    pnlPreset.spacing = 8;
    pnlPreset.margins = 15;

    var cbUsePreset = pnlPreset.add("checkbox", undefined, "Use Platform Preset (unchecked = Custom)");
    var presetRow = pnlPreset.add("group");
    presetRow.spacing = 8;
    presetRow.alignment = ["left", "center"];
    var cbPlatform = [];
    for (var pi = 0; pi < PLATFORMS.length; pi++) {
        var pcb = presetRow.add("checkbox", undefined, PLATFORMS[pi].name);
        pcb.helpTip = PLATFORMS[pi].name + ": " + PLATFORMS[pi].tip;
        cbPlatform.push(pcb);
    }
    addSpacer(pnlPreset);

    var lblPresetInfo = pnlPreset.add("statictext", undefined, "", { multiline: true });
    lblPresetInfo.alignment = ["fill", "top"];
    lblPresetInfo.preferredSize = [540, 140];

    var pnlFormat = tabExp.add("panel", undefined, "Format Export (Custom)");
    pnlFormat.orientation = "row";
    pnlFormat.margins = 15;
    pnlFormat.spacing = 10;
    var cbPng = pnlFormat.add("checkbox", undefined, "PNG");
    var cbJpg = pnlFormat.add("checkbox", undefined, "JPG");
    var cbSvg = pnlFormat.add("checkbox", undefined, "SVG");
    var cbEps = pnlFormat.add("checkbox", undefined, "EPS");

    var pnlSetting = tabExp.add("panel", undefined, "Settings");
    pnlSetting.orientation = "column";
    pnlSetting.alignChildren = "left";
    pnlSetting.spacing = 8;
    pnlSetting.margins = 15;

    var rowRange = pnlSetting.add("group");
    rowRange.spacing = 8;
    rowRange.add("statictext", undefined, "Export Range:").preferredSize.width = 110;
    var etRange = rowRange.add("edittext", undefined, "1-" + sourceDoc.artboards.length);
    etRange.characters = 10;

    addSpacer(pnlSetting);

    var rowChecks = pnlSetting.add("group");
    rowChecks.spacing = 10;
    var cbTrans = rowChecks.add("checkbox", undefined, "PNG Transparent");
    var cbUseArtboard = rowChecks.add("checkbox", undefined, "Use Artboards (1 file per artboard)");
    cbUseArtboard.value = true;
    var cbSaveAi = rowChecks.add("checkbox", undefined, "Save source (.AI)");

    function updatePresetUI() {
        var on = cbUsePreset.value;
        var lines = [];
        for (var i = 0; i < PLATFORMS.length; i++) {
            cbPlatform[i].enabled = on;
            if (on && cbPlatform[i].value) lines.push("- " + PLATFORMS[i].name + ": " + PLATFORMS[i].tip);
        }
        pnlFormat.enabled = !on;
        cbUseArtboard.enabled = !on;
        lblPresetInfo.text = !on ? "Custom mode: choose the export formats yourself."
            : (lines.length ? lines.join("\n") : "Check at least one platform.");
    }
    cbUsePreset.onClick = updatePresetUI;
    for (var pj = 0; pj < cbPlatform.length; pj++) cbPlatform[pj].onClick = updatePresetUI;
    updatePresetUI();

    var rowExpBtn = tabExp.add("group");
    rowExpBtn.alignment = ["right", "top"];
    var btnOpen = rowExpBtn.add("button", undefined, "Open Folder");
    btnOpen.enabled = false;
    var btnExport = rowExpBtn.add("button", undefined, "Export Now");
    var lastExportFolder = null;

    // Handler tombol berjalan saat win.show() masih aktif, jadi array ini
    // harus sudah ter-init SEBELUM dialog ditampilkan.
    var openTempDocs = [];

    btnOpen.onClick = function () {
        try {
            if (lastExportFolder && lastExportFolder.exists) lastExportFolder.execute();
        } catch (e) {
            alert("Cannot open folder: " + e.message);
        }
    };

    btnChooseRoot.onClick = function () {
        try {
            var f = Folder.selectDialog("Select Output Folder");
            if (f == null) return;
            setOutputFolder(f);
        } catch (e) {
            alert("Cannot select folder: " + e.message);
        }
    };

    var savedOutputFolder = loadOutputFolder();
    if (savedOutputFolder) setOutputFolder(savedOutputFolder);

    // -----------------------------------------------------
    // FOOTER
    // -----------------------------------------------------
    var footer = win.add("group");
    footer.alignChildren = ["fill", "center"];
    var credit = footer.add("statictext", undefined, "Script by @beamebeam");
    credit.alignment = ["center", "center"];

    tabs.selection = (items.length > 0) ? tabPack : tabExp;

    function refreshTarget(resetRange) {
        try {
            var d = app.activeDocument;
            lblTarget.text = "Target: " + d.name + "  (" + d.artboards.length + " artboard)";
            if (resetRange) etRange.text = "1-" + d.artboards.length;
        } catch (e) {}
    }
    refreshTarget(true);

    win.onShow = function () { win.layout.layout(true); };
    win.onClose = function () {
        // Preview Editor bersifat sementara: selalu dibersihkan saat dialog ditutup.
        clearEditorPreview();
        return true;
    };

    // -----------------------------------------------------
    // EDITOR : tombol Preview & Generate
    // Hanya menjalankan fitur yang dicentang di container Editor.
    // -----------------------------------------------------
    btnEditPreview.onClick = function () {
        try {
            clearEditorPreview();
            if (!eAddOffset.value) {
                alert("Check the 'Add Offsetpath' feature in the Editor tab first.");
                return;
            }
            var d = app.activeDocument;
            if (!d) { alert("No active document."); return; }

            var originals = validEditorItems(editorSelection());
            if (originals.length === 0) {
                alert("Select objects in the document first, then run Preview.");
                return;
            }

            var amount = readNum(eOffset, "Offset Path", 0.01);
            var hexColor = String(eOffsetColor.text);
            parseHexRGB(hexColor);

            var res = buildEditorOffsets(originals, amount, hexColor, true);
            editorPreviewItems = res.items.slice(0);
            editorPreviewOriginals = originals.slice(0);
            editorPreviewDoc = d;
            try { d.selection = null; } catch (eSel) {}
            app.redraw();

            if (res.errors.length) {
                alert("Preview finished with notes:\n" + res.errors.join("\n"));
            }
        } catch (e) {
            alert("Error: " + e.message + (e.line ? " (line " + e.line + ")" : ""));
        }
    };

    btnEditGenerate.onClick = function () {
        try {
            if (!eAddOffset.value) {
                alert("Check the 'Add Offsetpath' feature in the Editor tab first.");
                return;
            }
            var d = app.activeDocument;
            if (!d) { alert("No active document."); return; }

            // Kalau ada preview, pakai objek asal preview; kalau tidak, pakai seleksi saat ini.
            var originals = (editorPreviewOriginals.length ? editorPreviewOriginals.slice(0) : editorSelection());
            clearEditorPreview();

            originals = validEditorItems(originals);
            if (originals.length === 0) {
                alert("Select objects in the document first.");
                return;
            }

            var amount = readNum(eOffset, "Offset Path", 0.01);
            var hexColor = String(eOffsetColor.text);
            parseHexRGB(hexColor);

            var res = buildEditorOffsets(originals, amount, hexColor, false);
            selectEditorOriginals(originals);
            app.redraw();

            var msg = "Offset Path done: " + res.items.length + " of " + originals.length + " objects.";
            if (res.errors.length) msg += "\n\nFailed:\n" + res.errors.join("\n");
            alert(msg);
        } catch (e) {
            alert("Error: " + e.message + (e.line ? " (line " + e.line + ")" : ""));
        }
    };

    btnPack.onClick = function () {
        try {
            // Preview Editor masih objek sementara: bersihkan supaya tidak ikut ter-pack.
            clearEditorPreview();
            syncPackSource();
            var createdDoc = (modeDrop.selection.index === 0) ? runSinglePack() : runBundlePack();
            refreshTarget(true);
            return createdDoc;
        } catch (e) {
            alert("Error: " + e.message + (e.line ? " (line " + e.line + ")" : ""));
            return null;
        }
    };

    btnExport.onClick = function () {
        try {
            clearEditorPreview();
            runExport();
            refreshTarget(false);
        } catch (e) {
            alert("Error: " + e.message + (e.line ? " (line " + e.line + ")" : ""));
        }
    };

    win.show();

    // =====================================================
    // EDITOR : ADD OFFSETPATH
    // Alur sama dengan Batch-Group-Offset-Tool:
    // duplicate -> Pathfinder Unite -> Offset Path -> Expand
    // hasil offset diletakkan tepat di belakang objek aslinya.
    // =====================================================
    function validEditorItems(list) {
        var out = [];
        for (var i = 0; i < list.length; i++) {
            try { if (list[i] && list[i].typename) out.push(list[i]); } catch (e) {}
        }
        return out;
    }

    function editorSelection() {
        return collectSelection(app.activeDocument);
    }

    function selectEditorOriginals(originals) {
        try {
            var d = app.activeDocument;
            d.selection = null;
            for (var i = 0; i < originals.length; i++) {
                try { originals[i].selected = true; } catch (eSel) {}
            }
        } catch (e) {}
    }

    function clearEditorPreview() {
        var items = editorPreviewItems;
        var originals = editorPreviewOriginals;
        var doc = editorPreviewDoc;

        if (items.length) {
            try {
                if (doc && docIsOpen(doc)) app.activeDocument = doc;
            } catch (eDoc) {}
            for (var i = items.length - 1; i >= 0; i--) {
                try { if (items[i]) items[i].remove(); } catch (eRm) {}
            }
            try { app.redraw(); } catch (eRd) {}
        }

        editorPreviewItems = [];
        editorPreviewOriginals = [];
        editorPreviewDoc = null;

        // Kembalikan seleksi ke objek asal supaya bisa lanjut Preview/Generate/Pack.
        if (originals.length) {
            try {
                if (doc && docIsOpen(doc)) {
                    app.activeDocument = doc;
                    doc.selection = null;
                    for (var j = 0; j < originals.length; j++) {
                        try { if (originals[j] && originals[j].typename) originals[j].selected = true; } catch (eSel2) {}
                    }
                }
            } catch (eRestore) {}
        }
    }

    function buildEditorOffsets(originals, amount, hexColor, preview) {
        var d = app.activeDocument;
        var made = [], errors = [];
        for (var i = 0; i < originals.length; i++) {
            try {
                var offsetItem = createOffsetForItem(originals[i], amount, hexColor, d);
                if (preview) {
                    // Preview sementara: semi transparan dan bisa dibersihkan.
                    try { offsetItem.opacity = 45; } catch (eOp) {}
                } else {
                    offsetItem.move(originals[i], ElementPlacement.PLACEAFTER);
                }
                made.push(offsetItem);
            } catch (eItem) {
                errors.push("Object " + (i + 1) + ": " + eItem.message);
            }
        }
        return { items: made, errors: errors };
    }

    // =====================================================
    // PACKING
    // =====================================================
    function readNum(edit, label, min) {
        var v = parseFloat(String(edit.text).replace(",", "."));
        if (isNaN(v) || v < min) throw new Error("Invalid input for '" + label + "'.");
        return v;
    }

    function getOrderedItems() {
        return sortItems(items.slice(0), sortDrop.selection.index);
    }

    // mode 0 = urutan seleksi
    // mode 1 = baris dari atas, tiap baris kiri -> kanan
    // mode 2 = baris dari atas, tiap baris kanan -> kiri
    // mode 3 = kolom dari kiri, tiap kolom atas -> bawah
    // mode 4 = kolom dari kanan, tiap kolom atas -> bawah
    function sortItems(list, mode) {
        if (mode === 0 || list.length < 2) return list;
        var rowWise = (mode === 1 || mode === 2);
        var info = [], sumSize = 0, i, b;
        for (i = 0; i < list.length; i++) {
            b = list[i].visibleBounds;
            var o = { item: list[i], cx: (b[0] + b[2]) / 2, cy: (b[1] + b[3]) / 2, w: b[2] - b[0], h: b[1] - b[3] };
            o.p = rowWise ? o.cy : o.cx;   // koordinat pengelompokan
            sumSize += rowWise ? o.h : o.w;
            info.push(o);
        }
        var tol = (sumSize / info.length) * 0.5;

        // baris: atas -> bawah (cy turun). kolom: kiri -> kanan (mode 3) atau kanan -> kiri (mode 4)
        if (rowWise) info.sort(function (a, c) { return c.p - a.p; });
        else if (mode === 3) info.sort(function (a, c) { return a.p - c.p; });
        else info.sort(function (a, c) { return c.p - a.p; });

        var groups = [], cur = [info[0]], curP = info[0].p;
        for (i = 1; i < info.length; i++) {
            if (Math.abs(info[i].p - curP) <= tol) {
                cur.push(info[i]);
                var sum = 0;
                for (var k = 0; k < cur.length; k++) sum += cur[k].p;
                curP = sum / cur.length;
            } else {
                groups.push(cur);
                cur = [info[i]];
                curP = info[i].p;
            }
        }
        groups.push(cur);

        var result = [];
        for (i = 0; i < groups.length; i++) {
            if (mode === 1) groups[i].sort(function (a, c) { return a.cx - c.cx; });
            else if (mode === 2) groups[i].sort(function (a, c) { return c.cx - a.cx; });
            else groups[i].sort(function (a, c) { return c.cy - a.cy; });
            for (var j = 0; j < groups[i].length; j++) result.push(groups[i][j].item);
        }
        return result;
    }

    // Build a new RGB document with artboards laid out in a grid.
    function createPackDoc(abCount, w, h, layoutCols, padding) {
        abCount = Math.max(1, Math.floor(abCount));
        var origW = Math.max(1, w);
        var origH = Math.max(1, h);
        w = origW;
        h = origH;
        if (w > MAX_AB_SIDE || h > MAX_AB_SIDE) {
            throw new Error("Artboard size is too large (max " + MAX_AB_SIDE + " px).");
        }
        if (abCount > 1000) {
            throw new Error("Too many artboards (" + abCount + "). Illustrator allows a maximum of 1000.");
        }
        var requestedCols = Math.max(1, Math.min(Math.floor(layoutCols), abCount));
        var maxSpan = 12000;
        var maxGap = (padding == null) ? AB_GAP : Math.max(0, Math.floor(padding));

        // Scale down artboard size only if a single artboard cannot fit the canvas.
        var sizeScale = 1;
        if (w > maxSpan) sizeScale = Math.min(sizeScale, maxSpan / w);
        if (h > maxSpan) sizeScale = Math.min(sizeScale, maxSpan / h);
        if (sizeScale < 1) {
            w = Math.max(1, Math.floor(w * sizeScale));
            h = Math.max(1, Math.floor(h * sizeScale));
            maxGap = Math.max(0, Math.floor(maxGap * sizeScale));
        }

        // Pick a layout that fits. Prefer requested columns; otherwise closest fit.
        var cols = requestedCols;
        var bestCols = -1;
        var bestDist = 1e9;
        for (var c = 1; c <= abCount; c++) {
            var r = Math.ceil(abCount / c);
            var tw0 = c * w;
            var th0 = r * h;
            if (tw0 > maxSpan || th0 > maxSpan) continue;
            var dist = Math.abs(c - requestedCols);
            if (dist < bestDist) {
                bestDist = dist;
                bestCols = c;
                if (dist === 0) break;
            }
        }

        if (bestCols < 0) {
            // Last resort: scale down artboards/gap so all artboards still fit.
            var bestS = 0;
            var fitCols = 1;
            for (var c2 = 1; c2 <= abCount; c2++) {
                var r2 = Math.ceil(abCount / c2);
                var sFit = Math.min(maxSpan / (c2 * w), maxSpan / (r2 * h));
                if (sFit > bestS) {
                    bestS = sFit;
                    fitCols = c2;
                }
            }
            bestS = Math.max(0.05, bestS * 0.98);
            w = Math.max(1, Math.floor(w * bestS));
            h = Math.max(1, Math.floor(h * bestS));
            maxGap = Math.max(0, Math.floor(maxGap * bestS));
            bestCols = fitCols;
        }

        cols = bestCols;
        var rowsCount = Math.ceil(abCount / cols);

        // Maximize gap (up to maxGap) while staying within canvas limits.
        var gap = 0;
        for (var g = maxGap; g >= 0; g -= 10) {
            var twg = cols * w + Math.max(0, cols - 1) * g;
            var thg = rowsCount * h + Math.max(0, rowsCount - 1) * g;
            if (twg <= maxSpan && thg <= maxSpan) {
                gap = g;
                break;
            }
        }

        var totalW = cols * w + Math.max(0, cols - 1) * gap;
        var totalH = rowsCount * h + Math.max(0, rowsCount - 1) * gap;

        // Center layout around origin to avoid AOoC errors from far negative coordinates.
        var startX = Math.round(-totalW / 2);
        var startY = Math.round(totalH / 2);

        var d = app.documents.add(DocumentColorSpace.RGB, w, h);
        for (var i = 0; i < abCount; i++) {
            var col = i % cols;
            var row = Math.floor(i / cols);
            var left = startX + col * (w + gap);
            var top = startY - row * (h + gap);
            var rect = [left, top, left + w, top - h];
            try {
                if (i === 0) d.artboards[0].artboardRect = rect;
                else d.artboards.add(rect);
            } catch (eAb) {
                try { d.close(SaveOptions.DONOTSAVECHANGES); } catch (eCloseDoc) {}
                throw new Error(
                    "Failed to create artboard #" + (i + 1) + " (" + Math.round(w) + "x" + Math.round(h) +
                    " @ " + Math.round(left) + "," + Math.round(top) + "): " + eAb.message
                );
            }
        }
        d._packLayout = {
            cols: cols,
            rows: rowsCount,
            gap: gap,
            abW: w,
            abH: h,
            requestedCols: requestedCols,
            scaled: (Math.abs(w - origW) > 0.01 || Math.abs(h - origH) > 0.01)
        };
        return d;
    }

    function makeBgColor(list) {
        var mode = bgDrop.selection.index;
        var c = new RGBColor();
        if (mode === 0) return null;
        if (mode === 1) { c.red = 255; c.green = 255; c.blue = 255; return c; }
        if (mode === 2) { c.red = 0; c.green = 0; c.blue = 0; return c; }
        if (mode === 4) return parseHexRGB(etBgHex.text); // Choose Color
        var dom = dominantColor(list);
        // Tint Strength = seberapa kuat warna dominan (10-50%); sisanya putih
        var L = 1 - Math.round(tintSlider.value) / 100;
        c.red   = Math.round(dom[0] * (1 - L) + 255 * L);
        c.green = Math.round(dom[1] * (1 - L) + 255 * L);
        c.blue  = Math.round(dom[2] * (1 - L) + 255 * L);
        return c;
    }

    function addBackground(d, abRect, color) {
        var r = d.pathItems.rectangle(abRect[1], abRect[0], abRect[2] - abRect[0], abRect[1] - abRect[3]);
        r.filled = true;
        r.stroked = false;
        r.fillColor = color;
        r.name = "Background";
        r.zOrder(ZOrderMethod.SENDTOBACK);
        return r;
    }

    function fitElement(obj, tw, th, scaleStroke) {
        if (tw <= 0 || th <= 0) return;
        var b = obj.visibleBounds;
        var w = b[2] - b[0];
        var h = b[1] - b[3];
        if (w <= 0 || h <= 0) return;
        var pct = Math.min(tw / w, th / h) * 100;
        // Scale Stroke aktif: ketebalan & pattern stroke ikut berskala.
        // Dimatikan: stroke dipertahankan pada ketebalan 100%.
        obj.resize(pct, pct, true, true, true, scaleStroke, scaleStroke ? pct : 100, Transformation.CENTER);
    }

    function centerElement(obj, rect) {
        var b = obj.visibleBounds;
        var dx = (rect[0] + rect[2]) / 2 - (b[0] + b[2]) / 2;
        var dy = (rect[1] + rect[3]) / 2 - (b[1] + b[3]) / 2;
        obj.translate(dx, dy);
    }

    // =====================================================
    // PACK ITEM PREPARATION
    // Offset Path sekarang dijalankan terpisah di tab Editor,
    // jadi packing hanya menduplikasi artwork apa adanya.
    // =====================================================
    function getDocSelection(d) {
        var out = [];
        try {
            var sel = d.selection;
            if (sel && sel.typename !== "TextRange" && sel.length) {
                for (var i = 0; i < sel.length; i++) {
                    if (sel[i] && sel[i].typename) out.push(sel[i]);
                }
            }
        } catch (e) {}
        return out;
    }

    function groupSelectedInDoc(d, name) {
        var selected = getDocSelection(d);
        if (selected.length === 0) throw new Error("No objects selected to group.");
        if (selected.length === 1) return selected[0];

        var g = d.groupItems.add();
        if (name) g.name = name;
        // Move from back to front so the original stacking order is retained.
        for (var i = selected.length - 1; i >= 0; i--) {
            selected[i].move(g, ElementPlacement.PLACEATBEGINNING);
        }
        d.selection = null;
        g.selected = true;
        return g;
    }

    function outlineStrokesOnCopy(item, d) {
        app.activeDocument = d;
        d.selection = null;
        item.selected = true;

        // Illustrator command: Object > Path > Outline Stroke.
        app.executeMenuCommand("Live Outline Stroke");
        app.executeMenuCommand("expandStyle");

        var selected = getDocSelection(d);
        if (selected.length === 0) {
            throw new Error("Outline Stroke failed to process the artwork.");
        }
        d.selection = null;
        if (selected.length === 1) return selected[0];

        for (var i = 0; i < selected.length; i++) selected[i].selected = true;
        return groupSelectedInDoc(d, "Outlined Strokes");
    }

    function parseHexRGB(hex) {
        var value = String(hex).replace(/^\s+|\s+$/g, "").replace(/^#/, "");
        if (!/^[0-9A-Fa-f]{6}$/.test(value)) {
            throw new Error("Invalid HEX. Use 6 digits, for example FFFFFF or #FFFFFF.");
        }
        var color = new RGBColor();
        color.red = parseInt(value.substr(0, 2), 16);
        color.green = parseInt(value.substr(2, 2), 16);
        color.blue = parseInt(value.substr(4, 2), 16);
        return color;
    }

    function applySolidFillNoStroke(item, color, depth) {
        if (!item || depth > 20) return;
        var type = item.typename;
        if (type === "GroupItem") {
            for (var i = 0; i < item.pageItems.length; i++) {
                applySolidFillNoStroke(item.pageItems[i], color, depth + 1);
            }
        } else if (type === "CompoundPathItem") {
            for (var j = 0; j < item.pathItems.length; j++) {
                applySolidFillNoStroke(item.pathItems[j], color, depth + 1);
            }
        } else if (type === "PathItem") {
            if (item.clipping) return;
            item.filled = true;
            item.fillColor = color;
            item.stroked = false;
        }
    }

    function createOffsetForItem(baseCopy, amount, hexColor, d) {
        app.activeDocument = d;

        // Work on a second duplicate so the copied original remains unchanged.
        var offsetWork = baseCopy.duplicate(baseCopy, ElementPlacement.PLACEBEFORE);
        d.selection = null;
        offsetWork.selected = true;

        // Unite all vector shapes in the offset-working copy.
        app.executeMenuCommand("Live Pathfinder Add");
        app.executeMenuCommand("expandStyle");

        var unitedSelection = getDocSelection(d);
        if (unitedSelection.length === 0) {
            try { offsetWork.remove(); } catch (eRmWork) {}
            throw new Error("Pathfinder Unite produced no objects.");
        }

        d.selection = null;
        var united;
        if (unitedSelection.length === 1) {
            united = unitedSelection[0];
        } else {
            for (var u = 0; u < unitedSelection.length; u++) unitedSelection[u].selected = true;
            united = groupSelectedInDoc(d, "Offset Unite");
        }

        var effectXML =
            '<LiveEffect name="Adobe Offset Path">' +
            '<Dict data="' +
            'R mlim 4 ' +
            'R ofst ' + amount + ' ' +
            'I jntp 0 ' +
            '"/>' +
            '</LiveEffect>';

        united.applyEffect(effectXML);
        app.redraw();

        d.selection = null;
        united.selected = true;
        app.executeMenuCommand("expandStyle");

        var expanded = getDocSelection(d);
        if (expanded.length === 0) {
            try { united.remove(); } catch (eRmUnited) {}
            throw new Error("Expand Offset Path produced no objects.");
        }

        d.selection = null;
        var offsetResult;
        if (expanded.length === 1) {
            offsetResult = expanded[0];
        } else {
            for (var e = 0; e < expanded.length; e++) expanded[e].selected = true;
            offsetResult = groupSelectedInDoc(d, "Offset Path");
        }

        // Offset result is a solid fill with no stroke, using the user HEX color.
        var solidColor = parseHexRGB(hexColor);
        applySolidFillNoStroke(offsetResult, solidColor, 0);
        return offsetResult;
    }

    function duplicatePackItem(source, destinationDoc) {
        // Packing source is the document synchronized by syncPackSource().
        app.activeDocument = itemsDoc;
        var copy = source.duplicate(destinationDoc, ElementPlacement.PLACEATBEGINNING);
        app.activeDocument = destinationDoc;
        return copy;
    }

    function artboardCountText(n) {
        return n + " artboard" + (n === 1 ? "" : "s");
    }

    function runSinglePack() {
        var w = readNum(sW, "Artboard Width", 1);
        var h = readNum(sH, "Artboard Height", 1);
        var cols = Math.floor(readNum(sCols, "Artboard Columns", 1));
        var padding = Math.floor(readNum(sPadding, "Artboard Padding", 0));
        if (bgDrop.selection.index === 4) parseHexRGB(etBgHex.text);
        if (sScale.value && (padding * 2 >= w || padding * 2 >= h)) {
            throw new Error("Artboard Padding is too large for the artboard size.");
        }

        var list = getOrderedItems();
        var newDoc = createPackDoc(list.length, w, h, cols, AB_GAP);
        var layout = newDoc._packLayout || { abW: w, abH: h, cols: cols, gap: AB_GAP, scaled: false, requestedCols: cols };
        var outW = layout.abW;
        var outH = layout.abH;
        var outPadding = padding;
        // Keep padding valid when artboard was auto-scaled to fit canvas.
        var scaleRatio = Math.min(outW / w, outH / h);
        if (scaleRatio < 0.999) outPadding = Math.floor(outPadding * scaleRatio);
        if (sScale.value) {
            outPadding = Math.max(0, Math.min(outPadding, Math.floor(Math.min(outW, outH) / 2) - 1));
        }

        for (var i = 0; i < list.length; i++) {
            var abRect = newDoc.artboards[i].artboardRect;
            var bgColor = makeBgColor([list[i]]);
            if (bgColor) addBackground(newDoc, abRect, bgColor);

            // Scale Stroke runs during Scale to Fit, before Embed Stroke.
            var copy = duplicatePackItem(list[i], newDoc);
            if (sScale.value) fitElement(copy, outW - outPadding * 2, outH - outPadding * 2, cbScaleStroke.value);
            if (cbEmbedStroke.value) copy = outlineStrokesOnCopy(copy, newDoc);
            centerElement(copy, abRect);
        }
        newDoc.selection = null;
        var msg = "Success! Single Pack Generated (" + artboardCountText(list.length) + ").";
        if (layout.scaled || layout.cols !== layout.requestedCols || layout.gap !== AB_GAP) {
            msg += "\n\nLayout was adjusted automatically to fit:";
            msg += "\n- Artboard: " + Math.round(outW) + "x" + Math.round(outH) + " px";
            msg += "\n- Columns: " + layout.cols + " (requested " + layout.requestedCols + ")";
            msg += "\n- Artboard Gap: " + layout.gap + " px";
            if (outPadding !== padding) msg += "\n- Artboard Padding: " + outPadding + " px (adjusted)";
        }
        alert(msg);
        return newDoc;
    }

    function runBundlePack() {
        var w = readNum(bW, "Artboard Width", 1);
        var h = readNum(bH, "Artboard Height", 1);
        var cols = Math.floor(readNum(bCols, "Grid Columns", 1));
        var rows = Math.floor(readNum(bRows, "Grid Rows", 1));
        var padding = Math.floor(readNum(bPadding, "Artboard Padding", 0));
        if (bgDrop.selection.index === 4) parseHexRGB(etBgHex.text);
        var slotW = w / cols;
        var slotH = h / rows;
        if (bScale.value && (padding * 2 >= slotW || padding * 2 >= slotH)) {
            throw new Error("Artboard Padding is too large for the grid cell size.");
        }

        var list = getOrderedItems();
        var perBoard = cols * rows;
        var totalAb = Math.ceil(list.length / perBoard);
        var newDoc = createPackDoc(totalAb, w, h, BUNDLE_AB_COLS, AB_GAP);
        var layout = newDoc._packLayout || { abW: w, abH: h, cols: BUNDLE_AB_COLS, gap: AB_GAP, scaled: false, requestedCols: BUNDLE_AB_COLS };
        var outW = layout.abW;
        var outH = layout.abH;
        var outSlotW = outW / cols;
        var outSlotH = outH / rows;
        var outPadding = padding;
        var scaleRatioB = Math.min(outW / w, outH / h);
        if (scaleRatioB < 0.999) outPadding = Math.floor(outPadding * scaleRatioB);
        if (bScale.value) {
            outPadding = Math.max(0, Math.min(outPadding, Math.floor(Math.min(outSlotW, outSlotH) / 2) - 1));
        }

        for (var a = 0; a < totalAb; a++) {
            var abRect = newDoc.artboards[a].artboardRect;
            var chunk = list.slice(a * perBoard, (a + 1) * perBoard);

            var bgColor = makeBgColor(chunk);
            if (bgColor) addBackground(newDoc, abRect, bgColor);

            for (var k = 0; k < chunk.length; k++) {
                var colIdx = k % cols;
                var rowIdx = Math.floor(k / cols);
                var sL = abRect[0] + colIdx * outSlotW;
                var sT = abRect[1] - rowIdx * outSlotH;
                var slotRect = [sL, sT, sL + outSlotW, sT - outSlotH];

                // Scale Stroke runs during Scale to Fit, before Embed Stroke.
                var copy = duplicatePackItem(chunk[k], newDoc);
                if (bScale.value) fitElement(copy, outSlotW - outPadding * 2, outSlotH - outPadding * 2, cbScaleStroke.value);
                if (cbEmbedStroke.value) copy = outlineStrokesOnCopy(copy, newDoc);
                centerElement(copy, slotRect);
            }
        }
        newDoc.selection = null;
        var msgB = "Success! Bundle Pack Generated (" + artboardCountText(totalAb) + ").";
        if (layout.scaled || layout.gap !== AB_GAP) {
            msgB += "\n\nLayout was adjusted automatically to fit:";
            msgB += "\n- Artboard: " + Math.round(outW) + "x" + Math.round(outH) + " px";
            msgB += "\n- Artboard Gap: " + layout.gap + " px";
            if (outPadding !== padding) msgB += "\n- Artboard Padding: " + outPadding + " px (adjusted)";
        }
        alert(msgB);
        return newDoc;
    }

    // =====================================================
    // AUTO TINT : WARNA DOMINAN
    // =====================================================
    function colorToRGB(c, depth) {
        if (!c || depth > 3) return null;
        var t = c.typename;
        if (t === "RGBColor") return [c.red, c.green, c.blue];
        if (t === "CMYKColor") {
            var k = 1 - c.black / 100;
            return [255 * (1 - c.cyan / 100) * k, 255 * (1 - c.magenta / 100) * k, 255 * (1 - c.yellow / 100) * k];
        }
        if (t === "GrayColor") {
            var v = 255 * (1 - c.gray / 100);
            return [v, v, v];
        }
        if (t === "SpotColor") return colorToRGB(c.spot.color, depth + 1);
        if (t === "GradientColor") {
            var stops = c.gradient.gradientStops;
            var r = 0, g = 0, b = 0, n = 0;
            for (var i = 0; i < stops.length; i++) {
                var sc = colorToRGB(stops[i].color, depth + 1);
                if (sc) { r += sc[0]; g += sc[1]; b += sc[2]; n++; }
            }
            if (n > 0) return [r / n, g / n, b / n];
        }
        return null;
    }

    function addFill(acc, color, area) {
        var rgb = colorToRGB(color, 0);
        if (rgb && area > 0) acc.push({ r: rgb[0], g: rgb[1], b: rgb[2], w: area });
    }

    function collectFills(item, acc, depth) {
        if (depth > 12) return;
        var t;
        try {
            if (item.hidden) return;
            t = item.typename;
        } catch (e) { return; }
        try {
            var i, vb, a;
            if (t === "GroupItem") {
                for (i = 0; i < item.pageItems.length; i++) collectFills(item.pageItems[i], acc, depth + 1);
            } else if (t === "CompoundPathItem") {
                for (i = 0; i < item.pathItems.length; i++) collectFills(item.pathItems[i], acc, depth + 1);
            } else if (t === "PathItem") {
                if (item.clipping || !item.filled) return;
                a = 0;
                try { a = Math.abs(item.area); } catch (e1) {}
                if (!(a > 0)) {
                    vb = item.geometricBounds;
                    a = Math.abs((vb[2] - vb[0]) * (vb[1] - vb[3])) * 0.5;
                }
                addFill(acc, item.fillColor, a);
            } else if (t === "TextFrame") {
                vb = item.geometricBounds;
                a = Math.abs((vb[2] - vb[0]) * (vb[1] - vb[3])) * 0.3;
                addFill(acc, item.textRange.characterAttributes.fillColor, a);
            }
        } catch (e2) {}
    }

    // Warna dominan = kelompok warna dengan luas terbesar.
    // Warna jenuh diprioritaskan; putih diabaikan; hitam/abu berbobot kecil.
    function dominantColor(list) {
        var acc = [], i;
        for (i = 0; i < list.length; i++) collectFills(list[i], acc, 0);

        var buckets = {}, bestKey = null, bestW = 0;
        for (i = 0; i < acc.length; i++) {
            var c = acc[i];
            var mx = Math.max(c.r, c.g, c.b);
            var mn = Math.min(c.r, c.g, c.b);
            if (mn >= 240) continue;
            var sat = mx > 0 ? (mx - mn) / mx : 0;
            var wt = c.w * (0.1 + sat);
            var key = Math.floor(c.r / 32) + "_" + Math.floor(c.g / 32) + "_" + Math.floor(c.b / 32);
            var bk = buckets[key];
            if (!bk) { bk = { w: 0, r: 0, g: 0, b: 0 }; buckets[key] = bk; }
            bk.w += wt;
            bk.r += c.r * wt;
            bk.g += c.g * wt;
            bk.b += c.b * wt;
            if (bk.w > bestW) { bestW = bk.w; bestKey = key; }
        }
        if (bestKey === null) return [128, 128, 128];
        var B = buckets[bestKey];
        return [B.r / B.w, B.g / B.w, B.b / B.w];
    }

    // =====================================================
    // EXPORTING
    // =====================================================
    function cleanName(str) {
        var n = String(str).replace(/[\\\/:*?"<>|]/g, "_").replace(/^\s+|\s+$/g, "");
        return n === "" ? "Untitled" : n;
    }

    function parseRange(str, max) {
        var out = [], seen = {}, bad = [];
        var parts = String(str).replace(/\s+/g, "").split(",");
        for (var i = 0; i < parts.length; i++) {
            if (parts[i] === "") continue;
            var m = parts[i].match(/^(\d+)(?:-(\d+))?$/);
            if (!m) { bad.push(parts[i]); continue; }
            var a = parseInt(m[1], 10);
            var b = m[2] ? parseInt(m[2], 10) : a;
            if (a > b) { var tmp = a; a = b; b = tmp; }
            if (a < 1 || b > max) { bad.push(parts[i] + " (must be 1-" + max + ")"); continue; }
            for (var j = a; j <= b; j++) {
                if (!seen[j]) { seen[j] = true; out.push(j); }
            }
        }
        if (bad.length) throw new Error("Invalid Export Range: " + bad.join(", ") + ". Example: 1-3,5,8-10");
        if (out.length === 0) for (var k = 1; k <= max; k++) out.push(k);
        return out;
    }

    function unionBounds(arr) {
        var l = 1e9, t = -1e9, r = -1e9, b = 1e9;
        for (var i = 0; i < arr.length; i++) {
            var vb = arr[i].visibleBounds;
            if (vb[0] < l) l = vb[0];
            if (vb[1] > t) t = vb[1];
            if (vb[2] > r) r = vb[2];
            if (vb[3] < b) b = vb[3];
        }
        return [l, t, r, b];
    }


    // ---------- util umum ----------
    function r1(n) { return Math.round(n * 10) / 10; }
    function r2(n) { return Math.round(n * 100) / 100; }

    function ensureFolder(parent, childName) {
        var base = (parent && parent.fsName) ? parent.fsName : String(parent);
        var f = new Folder(base + "/" + childName);
        if (!f.exists) f.create();
        return f;
    }

    // Skala supaya MP masuk batas [minMP, maxMP]. 1 = tidak berubah.
    function scaleForMP(w, h, spec) {
        var mp = (w * h) / 1000000;
        if (mp <= 0) return 1;
        var target = null;
        if (spec.minMP && mp < spec.minMP) {
            target = spec.minMP * 1.05;
            if (spec.maxMP && target > spec.maxMP * 0.98) target = spec.maxMP * 0.98;
        } else if (spec.maxMP && mp > spec.maxMP) {
            target = spec.maxMP * 0.98;
        }
        return target === null ? 1 : Math.sqrt(target / mp);
    }

    // Skala final untuk satu output (artboard dibesarkan untuk vektor, skala export untuk raster)
    function scaleForOutput(w, h, spec, isVector) {
        var s;
        var longSide = Math.max(w, h);
        var shortSide = Math.min(w, h);
        if (spec.sidePx) {
            s = spec.sidePx / longSide;
        } else {
            s = scaleForMP(w, h, spec);
            if (spec.minDPI) s = Math.max(s, spec.minDPI / 72);

            if (spec.minEachSide || spec.maxEachSide) {
                // Magnific JPG: TIAP sisi harus 2000-10000 px (bukan hanya sisi terpanjang).
                var lo = spec.minEachSide ? spec.minEachSide / shortSide : 0;
                var hi = spec.maxEachSide ? spec.maxEachSide / longSide : Infinity;
                if (lo > hi) {
                    // Rasio terlalu ekstrem: tidak mungkin memenuhi keduanya.
                    // Patuhi batas atas agar file tidak melebihi maksimum, lalu laporkan di evaluate().
                    s = hi;
                } else {
                    if (s < lo) s = lo;
                    if (s > hi) s = hi;
                }
            } else {
                if (spec.minSide && longSide * s < spec.minSide) s = spec.minSide / longSide;
                if (spec.maxSide && longSide * s > spec.maxSide) s = spec.maxSide / longSide;
            }
        }
        var cap = isVector ? (MAX_AB_SIDE / longSide) : (MAX_RASTER_PCT / 100);
        if (s > cap) s = cap;
        return s;
    }

    // Objek bernama "Background" (dibuat oleh Pack) disembunyikan saat export PNG transparan
    function hideBackgrounds(doc) {
        var arr = [];
        for (var i = 0; i < doc.pageItems.length; i++) {
            var it = doc.pageItems[i];
            try {
                // Hide only top-level Pack backgrounds; avoid touching nested user layers/groups.
                if (it.name === "Background" && !it.hidden && it.typename === "PathItem") {
                    it.hidden = true;
                    arr.push(it);
                }
            } catch (e) {}
        }
        return arr;
    }

    function showItems(arr) {
        for (var i = 0; i < arr.length; i++) {
            try { arr[i].hidden = false; } catch (e) {}
        }
    }

    function selectArtboardItems(doc, abIdx) {
        app.activeDocument = doc;
        doc.artboards.setActiveArtboardIndex(abIdx);
        doc.selection = null;
        try {
            doc.selectObjectsOnActiveArtboard();
        } catch (e) {
            // Fallback for older/quirky Illustrator behavior.
            try {
                var ab = doc.artboards[abIdx].artboardRect;
                doc.selectObjectsOnActiveArtboard();
            } catch (e2) {}
        }
        var sel = doc.selection;
        var out = [];
        if (sel && sel.length && sel.typename !== "TextRange") {
            for (var i = 0; i < sel.length; i++) out.push(sel[i]);
        }
        return out;
    }

    // Bounding box karya seni pada satu artboard (null jika kosong)
    function artworkBounds(doc, abIdx) {
        var sel = selectArtboardItems(doc, abIdx);
        if (sel.length === 0) { doc.selection = null; return null; }
        var b = unionBounds(sel);
        doc.selection = null;
        return b;
    }

    function itemHasGradient(item, depth) {
        if (depth > 12) return false;
        var t, i;
        try {
            if (item.hidden) return false;
            t = item.typename;
        } catch (e) { return false; }
        try {
            if (t === "MeshItem") return true;
            if (t === "GroupItem") {
                for (i = 0; i < item.pageItems.length; i++) {
                    if (itemHasGradient(item.pageItems[i], depth + 1)) return true;
                }
            } else if (t === "CompoundPathItem") {
                for (i = 0; i < item.pathItems.length; i++) {
                    if (itemHasGradient(item.pathItems[i], depth + 1)) return true;
                }
            } else if (t === "PathItem") {
                if (item.clipping) return false;
                if (item.filled && item.fillColor.typename === "GradientColor") return true;
                if (item.stroked && item.strokeColor.typename === "GradientColor") return true;
            } else if (t === "TextFrame") {
                if (item.textRange.characterAttributes.fillColor.typename === "GradientColor") return true;
            }
        } catch (e2) {}
        return false;
    }

    function artboardHasGradient(doc, abIdx) {
        var sel = selectArtboardItems(doc, abIdx);
        doc.selection = null;
        for (var i = 0; i < sel.length; i++) {
            if (itemHasGradient(sel[i], 0)) return true;
        }
        return false;
    }

    // Skala objek terhadap titik (ox, oy); posisi relatif ikut berskala
    function scaleItemsAbout(list, ox, oy, s) {
        var pct = s * 100;
        for (var i = 0; i < list.length; i++) {
            var it = list[i];
            var b = it.visibleBounds;
            var nx = ox + (((b[0] + b[2]) / 2) - ox) * s;
            var ny = oy + (((b[1] + b[3]) / 2) - oy) * s;
            it.resize(pct, pct, true, true, true, true, pct, Transformation.CENTER);
            var b2 = it.visibleBounds;
            it.translate(nx - (b2[0] + b2[2]) / 2, ny - (b2[1] + b2[3]) / 2);
        }
    }

    // Semua dokumen sementara export dicatat supaya tetap bisa ditutup walau error di tengah jalan.
    // openTempDocs sudah di-init sebelum win.show().

    function closeTempDocs() {
        for (var i = openTempDocs.length - 1; i >= 0; i--) {
            try {
                if (docIsOpen(openTempDocs[i])) openTempDocs[i].close(SaveOptions.DONOTSAVECHANGES);
            } catch (e) {}
        }
        openTempDocs.length = 0;
    }

    // Buat dokumen sementara (RGB) seukuran 1 artboard x scale berisi semua objek di artboard itu.
    // Posisi objek terhadap artboard dipertahankan (ikut berskala), jadi tidak ada yang keluar dari artboard.
    function buildArtboardDoc(src, abIdx, scale) {
        scale = scale || 1;
        var abRect = src.artboards[abIdx].artboardRect;
        var abL = abRect[0], abT = abRect[1];
        var abW = abRect[2] - abRect[0];
        var abH = abRect[1] - abRect[3];

        var sel = selectArtboardItems(src, abIdx);
        if (sel.length === 0) { src.selection = null; return null; }

        var sb = unionBounds(sel);
        app.copy();
        src.selection = null;

        var tmp = app.documents.add(DocumentColorSpace.RGB, abW * scale, abH * scale);
        openTempDocs.push(tmp);
        app.activeDocument = tmp;
        app.paste();

        var psel = [], i;
        var pasted = tmp.selection;
        // Illustrator sometimes populates pageItems but not selection after paste.
        if (!pasted || !pasted.length || pasted.typename === "TextRange") {
            if (tmp.pageItems.length) {
                for (i = 0; i < tmp.pageItems.length; i++) psel.push(tmp.pageItems[i]);
            } else {
                try { tmp.close(SaveOptions.DONOTSAVECHANGES); } catch (eClose) {}
                openTempDocs.pop();
                app.activeDocument = src;
                return null;
            }
        }
        if (!psel.length) {
            for (i = 0; i < pasted.length; i++) psel.push(pasted[i]);
        }
        if (!psel.length) {
            try { tmp.close(SaveOptions.DONOTSAVECHANGES); } catch (eClose2) {}
            openTempDocs.pop();
            app.activeDocument = src;
            return null;
        }
        var pb = unionBounds(psel);
        var tRect = tmp.artboards[0].artboardRect;
        var ox = tRect[0], oy = tRect[1];

        // 1) kembalikan ke posisi relatif semula (skala 1)
        var dx = (ox + (sb[0] - abL)) - pb[0];
        var dy = (oy + (sb[1] - abT)) - pb[1];
        for (i = 0; i < psel.length; i++) psel[i].translate(dx, dy);

        // 2) skala terhadap pojok kiri-atas artboard
        if (Math.abs(scale - 1) > 0.0001) scaleItemsAbout(psel, ox, oy, scale);

        tmp.selection = null;
        return tmp;
    }

    function saveVector(tmp, fmt, file) {
        if (fmt === "SVG") {
            var svgOpt = new ExportOptionsSVG();
            svgOpt.saveMultipleArtboards = false;
            try { svgOpt.embedRasterImages = true; } catch (e1) {}
            try { svgOpt.cssProperties = SVGCSSPropertyLocation.PRESENTATIONATTRIBUTES; } catch (e2) {}
            try { svgOpt.fontType = SVGFontType.OUTLINEFONT; } catch (e3) {}
            try { svgOpt.documentEncoding = SVGDocumentEncoding.UTF8; } catch (e4) {}
            tmp.exportFile(file, ExportType.SVG, svgOpt);
        } else {
            var epsOpt = new EPSSaveOptions();
            epsOpt.compatibility = Compatibility.ILLUSTRATOR10;
            epsOpt.embedAllFonts = !!cbEmbedFont.value;
            epsOpt.includeDocumentThumbnails = false;
            epsOpt.saveMultipleArtboards = false;
            try { epsOpt.embedLinkedFiles = true; } catch (e5) {}
            tmp.saveAs(file, epsOpt);
        }
    }

    // Cek hasil export terhadap aturan platform; masalah dicatat di r.problems
    function evaluate(spec, info, r) {
        var p = [];
        if (!info.exists) {
            p.push("file not created");
        } else {
            var mb = info.bytes / 1048576;
            if (spec.minMP && info.mp < spec.minMP) p.push(r1(info.mp) + " MP (min " + spec.minMP + ")");
            if (spec.maxMP && info.mp > spec.maxMP) p.push(r1(info.mp) + " MP (max " + spec.maxMP + ")");
            if (spec.minMB && mb < spec.minMB) p.push(r2(mb) + " MB (min " + spec.minMB + ")");
            if (spec.maxMB && mb > spec.maxMB) p.push(r1(mb) + " MB (max " + spec.maxMB + ")");
            if (spec.minSide && info.longSide < spec.minSide) p.push("side " + Math.round(info.longSide) + " px (min " + spec.minSide + ")");
            if (spec.maxSide && info.longSide > spec.maxSide) p.push("side " + Math.round(info.longSide) + " px (max " + spec.maxSide + ")");
            if (spec.minEachSide && info.shortSide < spec.minEachSide) p.push("short side " + Math.round(info.shortSide) + " px (min per side " + spec.minEachSide + ")");
            if (spec.maxEachSide && info.longSide > spec.maxEachSide) p.push("side " + Math.round(info.longSide) + " px (max per side " + spec.maxEachSide + ")");
            if (spec.minDPI && 72 * info.scale < spec.minDPI - 0.01) p.push(Math.round(72 * info.scale) + " DPI (min " + spec.minDPI + ")");
        }
        if (p.length) r.problems.push("#" + info.n + ": " + p.join(", "));
    }

    // Export satu format: normal -> [baseFolder]/[subFolder atau FORMAT]/[nama]_[n].ext
    // pairFolder (Magnific) -> [baseFolder]/[nama]_[n]/[nama]_[n].ext
    function exportOutput(doc, spec, baseFolder, name, range, singleFile, progress) {
        var fmt = spec.fmt;
        var pairFolder = !!spec.pairFolder; // Magnific: folder [nama]_[n] berisi EPS + JPG
        var fmtFolder = pairFolder ? null : ensureFolder(baseFolder, spec.subFolder || fmt);
        var vector = (fmt === "EPS" || fmt === "SVG");
        var ext = "." + fmt.toLowerCase();
        var r = { fmt: fmt, count: 0, problems: [], notes: [], skipped: [], fallbacks: [], cancelled: false };

        var type = null, options = null, transparent = false;
        if (fmt === "PNG") {
            type = ExportType.PNG24;
            options = new ExportOptionsPNG24();
            transparent = !!spec.transparent || cbTrans.value;
            options.transparency = transparent;
        } else if (fmt === "JPG") {
            type = ExportType.JPEG;
            options = new ExportOptionsJPEG();
            options.qualitySetting = 100;
        }

        var hidden = [];
        if (transparent) hidden = hideBackgrounds(doc);

        try {
            if (!vector && singleFile) {
                if (progress && !progress.step("Export " + fmt + " (single file)")) {
                    r.cancelled = true;
                    return r;
                }
                options.artBoardClipping = false;
                var singleFolder = fmtFolder || ensureFolder(baseFolder, name);
                doc.exportFile(new File(singleFolder.fsName + "/" + name + ext), type, options);
                r.count++;
                return r;
            }

            for (var i = 0; i < range.length; i++) {
                if (progress && !progress.step("Export " + fmt + " - artboard " + range[i] +
                                               " (" + (i + 1) + "/" + range.length + ")")) {
                    r.cancelled = true;
                    break;
                }
                var abIdx = range[i] - 1;
                var abRect = doc.artboards[abIdx].artboardRect;
                var abW = abRect[2] - abRect[0];
                var abH = abRect[1] - abRect[3];
                var baseW = abW, baseH = abH;

                if (spec.bbox) {
                    var bb = artworkBounds(doc, abIdx);
                    if (!bb) { r.skipped.push(abIdx + 1); continue; }
                    baseW = bb[2] - bb[0];
                    baseH = bb[1] - bb[3];
                }

                var s = scaleForOutput(baseW, baseH, spec, vector);
                var outFolder = pairFolder
                    ? ensureFolder(baseFolder, name + "_" + (abIdx + 1))
                    : fmtFolder;
                var file = new File(outFolder.fsName + "/" + name + "_" + (abIdx + 1) + ext);

                if (vector) {
                    var tmp = buildArtboardDoc(doc, abIdx, s);
                    if (!tmp) { r.skipped.push(abIdx + 1); app.activeDocument = doc; continue; }
                    try {
                        saveVector(tmp, fmt, file);
                    } catch (err) {
                        try { tmp.close(SaveOptions.DONOTSAVECHANGES); } catch (e6) {}
                        // remove closed doc from temp list if present
                        if (openTempDocs.length && openTempDocs[openTempDocs.length - 1] === tmp) openTempDocs.pop();
                        app.activeDocument = doc;
                        throw err;
                    }
                    try { tmp.close(SaveOptions.DONOTSAVECHANGES); } catch (e6b) {}
                    if (openTempDocs.length && openTempDocs[openTempDocs.length - 1] === tmp) openTempDocs.pop();
                    app.activeDocument = doc;
                } else {
                    doc.artboards.setActiveArtboardIndex(abIdx);
                    options.artBoardClipping = true;
                    options.horizontalScale = s * 100;
                    options.verticalScale = s * 100;
                    doc.exportFile(file, type, options);
                }
                r.count++;

                var pxW = vector ? baseW * s : Math.round(baseW * s);
                var pxH = vector ? baseH * s : Math.round(baseH * s);
                var info = {
                    n: abIdx + 1,
                    scale: s,
                    mp: (pxW * pxH) / 1000000,
                    longSide: Math.max(pxW, pxH),
                    shortSide: Math.min(pxW, pxH),
                    exists: file.exists,
                    bytes: file.exists ? file.length : 0
                };
                evaluate(spec, info, r);

                // Aturan khusus MiriCanvas: SVG > 150 KB atau berisi gradien -> ekspor PNG pengganti
                if (spec.svgRule && info.exists) {
                    var why = "";
                    if (info.bytes / 1024 > spec.maxKB) {
                        why = "SVG " + Math.round(info.bytes / 1024) + " KB (over " + spec.maxKB + " KB)";
                    } else if (artboardHasGradient(doc, abIdx)) {
                        why = "gradient present";
                    }
                    if (why) {
                        r.notes.push("#" + info.n + ": " + why + " -> sent as PNG");
                        if (spec.fallbackSpec) {
                            var fb = exportOutput(doc, spec.fallbackSpec, baseFolder, name,
                                                  [abIdx + 1], false, progress);
                            r.fallbacks.push({ n: info.n, fmt: fb.fmt, files: fb.count, problems: fb.problems });
                            if (fb.problems.length) r.problems = r.problems.concat(fb.problems);
                            if (fb.cancelled) { r.cancelled = true; break; }
                            app.activeDocument = doc;
                        }
                    }
                }
            }
        } finally {
            showItems(hidden);
        }
        return r;
    }

    function joinList(arr) { return arr.join(", "); }

    function buildReport(results, exportFolder) {
        var out = ["Export Task Completed!", "Folder: " + exportFolder.fsName, ""];
        var lastPlatform = null;
        for (var i = 0; i < results.length; i++) {
            var r = results[i];
            if (r.platform !== lastPlatform) {
                if (r.platform) out.push("[" + r.platform + "]");
                lastPlatform = r.platform;
            }
            var indent = r.platform ? "  " : "";
            var head;
            if (!r.platform) head = "- " + r.fmt + ": " + r.count + " file";
            else head = (r.problems.length ? "✗ " : "✓ ") + r.fmt + ": " + r.count + " file" +
                        (r.problems.length ? ", " + r.problems.length + (r.problems.length === 1 ? " issue:" : " issues:") : "");
            out.push(indent + head);

            var j, lim = Math.min(r.problems.length, 6);
            for (j = 0; j < lim; j++) out.push(indent + "     " + r.problems[j]);
            if (r.problems.length > lim) out.push(indent + "     ... +" + (r.problems.length - lim) + " more");

            lim = Math.min(r.notes.length, 6);
            for (j = 0; j < lim; j++) out.push(indent + "     " + r.notes[j]);
            if (r.notes.length > lim) out.push(indent + "     ... +" + (r.notes.length - lim) + " more notes");

            lim = Math.min(r.fallbacks.length, 6);
            for (j = 0; j < lim; j++) {
                var fb = r.fallbacks[j];
                out.push(indent + "     -> fallback #" + fb.n + ": " + fb.fmt + " (" + fb.files + " file)" +
                    (fb.problems.length ? " [" + fb.problems.join(", ") + "]" : ""));
            }
            if (r.fallbacks.length > lim) out.push(indent + "     ... +" + (r.fallbacks.length - lim) + " more fallbacks");

            if (r.skipped.length) out.push(indent + "     Empty artboards skipped: " + joinList(r.skipped));
        }
        return out.join("\n");
    }

    function showReport(text, folder) {
        var w = new Window("dialog", "Export Result");
        w.orientation = "column";
        w.alignChildren = ["fill", "top"];
        w.margins = 16;
        var et = w.add("edittext", undefined, text, { multiline: true, readonly: true, scrolling: true });
        et.preferredSize = [480, 300];
        var g = w.add("group");
        g.alignment = ["right", "top"];
        var bOpen = g.add("button", undefined, "Open Folder");
        g.add("button", undefined, "OK", { name: "ok" });
        bOpen.onClick = function () {
            try { folder.execute(); } catch (e) {}
        };
        w.show();
    }

    // Progress palette: p.update() memproses event klik Cancel saat loop export berjalan.
    function makeProgress(total) {
        var p = new Window("palette", TITLE + " - Export", undefined, { closeButton: false });
        p.orientation = "column";
        p.alignChildren = ["fill", "top"];
        p.margins = 12;
        p.spacing = 8;
        var lbl = p.add("statictext", undefined, "Preparing...");
        lbl.preferredSize.width = 320;
        var bar = p.add("progressbar", undefined, 0, 0, Math.max(1, total));
        bar.preferredSize = [320, 16];
        var btn = p.add("button", undefined, "Cancel");
        btn.alignment = ["right", "top"];
        var cancelled = false;
        btn.onClick = function () {
            cancelled = true;
            lbl.text = "Cancelling after this file...";
            btn.enabled = false;
        };
        p.show();
        return {
            step: function (msg) {
                if (cancelled) return false;
                lbl.text = msg;
                bar.value = Math.min(bar.value + 1, bar.maxvalue);
                p.update();
                return true;
            },
            isCancelled: function () { return cancelled; },
            finish: function () { try { p.hide(); p.close(); } catch (e) {} }
        };
    }

    function runExport() {
        if (app.documents.length === 0) { alert("No active document."); return; }
        var doc = app.activeDocument;
        var usePreset = cbUsePreset.value;
        var jobs = [], i;

        if (usePreset) {
            for (i = 0; i < PLATFORMS.length; i++) {
                if (cbPlatform[i].value) jobs.push({
                    key: PLATFORMS[i].key,
                    name: PLATFORMS[i].name,
                    folder: PLATFORMS[i].folder,
                    specs: PLATFORMS[i].outputs
                });
            }
            if (jobs.length === 0) { alert("Check at least one platform."); return; }
        } else {
            var specs = [];
            if (cbPng.value) specs.push({ fmt: "PNG" });
            if (cbJpg.value) specs.push({ fmt: "JPG" });
            if (cbSvg.value) specs.push({ fmt: "SVG" });
            if (cbEps.value) specs.push({ fmt: "EPS" });
            if (specs.length === 0 && !cbSaveAi.value) { alert("Select at least one export format."); return; }
            if (specs.length) jobs.push({ key: "", name: "", specs: specs });
        }

        var baseName = cleanName(etName.text);
        // Validasi dulu, sebelum user repot memilih folder.
        var range = parseRange(etRange.text, doc.artboards.length);

        // Pakai folder yang sudah dipilih di tab Exporting. Kalau belum ada
        // (atau sudah tidak ada), baru minta sekali lalu disimpan untuk berikutnya.
        var rootFolder = outputFolder;
        if (!rootFolder || !rootFolder.exists) {
            rootFolder = Folder.selectDialog("Select Output Folder");
            if (rootFolder == null) return;
            setOutputFolder(rootFolder);
        }

        var exportFolder = ensureFolder(rootFolder, baseName);
        var origAB = doc.artboards.getActiveArtboardIndex();
        var singleFile = (!usePreset && !cbUseArtboard.value);
        var results = [];
        var cancelled = false;

        var totalSteps = cbSaveAi.value ? 1 : 0;
        var stepsPerSpec = singleFile ? 1 : range.length;
        for (i = 0; i < jobs.length; i++) totalSteps += jobs[i].specs.length * stepsPerSpec;
        var progress = makeProgress(Math.max(1, totalSteps));
        openTempDocs.length = 0;

        try {
            if (cbSaveAi.value) {
                if (progress.step("Saving .ai file ...")) {
                    var masterFolder = ensureFolder(exportFolder, "MASTER");
                    var aiOpt = new IllustratorSaveOptions();
                    try { aiOpt.embedAllFonts = !!cbEmbedFont.value; } catch (eAiFont) {}
                    try { aiOpt.fontSubsetThreshold = 100; } catch (eAiFont2) {}
                    doc.saveAs(new File(masterFolder.fsName + "/" + baseName + ".ai"), aiOpt);
                } else {
                    cancelled = true;
                }
            }

            for (var j = 0; j < jobs.length && !cancelled; j++) {
                var baseFolder = jobs[j].folder ? ensureFolder(exportFolder, jobs[j].folder) : exportFolder;
                var firstIdx = results.length;
                for (var k = 0; k < jobs[j].specs.length && !cancelled; k++) {
                    var res = exportOutput(doc, jobs[j].specs[k], baseFolder, baseName,
                                           range, singleFile, progress);
                    res.platform = jobs[j].name;
                    results.push(res);
                    if (res.cancelled) cancelled = true;
                }
                // Magnific: setiap folder [nama]_[n] wajib berisi EPS + JPG dengan nama sama.
                if (!cancelled && jobs[j].key === "magnific" && results.length - firstIdx === 2) {
                    var magnFolder = new Folder(exportFolder.fsName + "/MAGNIFIC");
                    for (var m = 0; m < range.length; m++) {
                        var n = range[m];
                        var skipE = false, skipJ = false, q;
                        for (q = 0; q < results[firstIdx].skipped.length; q++) {
                            if (results[firstIdx].skipped[q] === n) skipE = true;
                        }
                        for (q = 0; q < results[firstIdx + 1].skipped.length; q++) {
                            if (results[firstIdx + 1].skipped[q] === n) skipJ = true;
                        }
                        if (skipE && skipJ) continue; // artboard kosong memang dilewati keduanya

                        var stem = baseName + "_" + n;
                        var pairDir = new Folder(magnFolder.fsName + "/" + stem);
                        if (!new File(pairDir.fsName + "/" + stem + ".eps").exists ||
                            !new File(pairDir.fsName + "/" + stem + ".jpg").exists) {
                            results[firstIdx + 1].problems.push("#" + n + ": EPS/JPG pair incomplete");
                        }
                    }
                }
            }
        } finally {
            progress.finish();
            closeTempDocs();
            try { app.activeDocument = doc; } catch (e) {}
            try { doc.artboards.setActiveArtboardIndex(origAB); } catch (e) {}
            try { doc.selection = null; } catch (e) {}
        }

        if (cancelled) {
            alert("Export cancelled. Some files may already exist in:\n" + exportFolder.fsName);
            return;
        }

        lastExportFolder = exportFolder;
        btnOpen.enabled = true;

        var report = buildReport(results, exportFolder);
        if (cbSaveAi.value) report += "\n\nSource file: MASTER/" + baseName + ".ai";
        showReport(report, exportFolder);
    }

})();







