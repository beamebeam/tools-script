#target illustrator

/*
  BATCH GROUP OFFSET TOOL
  Select one or more GroupItems, then run this JSX.

  Each selected group is processed independently:
  duplicate -> Pathfinder Unite -> Offset Path -> Expand
  -> place the offset immediately behind its source group.

  Preview is manual: change the value, then click Update Preview.
  Test on a duplicate document first. Illustrator menu-command behavior
  can vary between versions and with complex artwork.
*/

(function () {
    if (app.documents.length === 0) {
        alert("Buka dokumen Illustrator terlebih dahulu.");
        return;
    }

    var doc = app.activeDocument;
    var originals = [];
    var previewItems = [];
    var busy = false;

    function snapshotSelection() {
        var arr = [];
        if (!doc.selection || doc.selection.length === 0) return arr;

        for (var i = 0; i < doc.selection.length; i++) {
            var item = doc.selection[i];
            if (item.typename !== "GroupItem") {
                throw new Error(
                    "Semua objek yang dipilih harus berupa Group. " +
                    "Objek nomor " + (i + 1) + " bukan Group."
                );
            }
            arr.push(item);
        }
        return arr;
    }

    try {
        originals = snapshotSelection();
    } catch (selectionError) {
        alert(selectionError.message);
        return;
    }

    if (originals.length === 0) {
        alert("Pilih satu atau beberapa Group terlebih dahulu.");
        return;
    }

    function clearPreview() {
        for (var i = previewItems.length - 1; i >= 0; i--) {
            try {
                if (previewItems[i]) previewItems[i].remove();
            } catch (e) {}
        }
        previewItems = [];
        app.redraw();
    }

    function currentSelection() {
        var result = [];
        if (!doc.selection) return result;

        for (var i = 0; i < doc.selection.length; i++) {
            result.push(doc.selection[i]);
        }
        return result;
    }

    function buildOffset(source, amount) {
        // Duplicate the source group in place.
        var duplicate = source.duplicate(source, ElementPlacement.PLACEBEFORE);

        doc.selection = null;
        duplicate.selected = true;

        // Unite duplicate artwork using Illustrator Pathfinder.
        app.executeMenuCommand("Live Pathfinder Add");
        app.executeMenuCommand("expandStyle");

        var selectedAfterUnite = currentSelection();
        if (selectedAfterUnite.length !== 1) {
            throw new Error(
                "Pathfinder Unite tidak menghasilkan satu objek. " +
                "Pastikan group berisi vector artwork yang dapat di-unite."
            );
        }

        var united = selectedAfterUnite[0];

        // Apply Offset Path live effect.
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

        // Expand the live Offset Path effect.
        doc.selection = null;
        united.selected = true;
        app.executeMenuCommand("expandStyle");

        var selectedAfterExpand = currentSelection();
        if (selectedAfterExpand.length !== 1) {
            throw new Error(
                "Expand Offset Path menghasilkan lebih dari satu objek. " +
                "Periksa kompleksitas artwork atau coba group yang lebih sederhana."
            );
        }

        return selectedAfterExpand[0];
    }

    function makePreview(amount) {
        clearPreview();

        amount = Number(amount);
        if (isNaN(amount) || amount <= 0) {
            throw new Error("Nilai offset harus lebih besar dari 0 pt.");
        }

        try {
            for (var i = 0; i < originals.length; i++) {
                var result = buildOffset(originals[i], amount);
                try { result.opacity = 45; } catch (opacityError) {}
                previewItems.push(result);
            }
        } catch (previewError) {
            clearPreview();
            throw previewError;
        }

        doc.selection = null;
        app.redraw();
    }

    var dlg = new Window("dialog", "Batch Group Offset");
    dlg.orientation = "column";
    dlg.alignChildren = ["fill", "top"];
    dlg.spacing = 10;
    dlg.margins = 16;

    var heading = dlg.add("statictext", undefined, "BATCH GROUP OFFSET");
    heading.graphics.font = ScriptUI.newFont("Arial", "BOLD", 16);

    dlg.add("statictext", undefined,
        originals.length + " group terpilih — setiap group diproses terpisah.");

    var valueRow = dlg.add("group");
    valueRow.add("statictext", undefined, "Offset distance:");
    var offsetInput = valueRow.add("edittext", undefined, "10");
    offsetInput.characters = 9;
    valueRow.add("statictext", undefined, "pt");

    dlg.add("statictext", undefined,
        "Preview bersifat sementara. Klik Update Preview setelah mengubah nilai.");

    var buttonRow = dlg.add("group");
    buttonRow.alignment = "right";

    var previewButton = buttonRow.add("button", undefined, "Update Preview");
    var clearButton = buttonRow.add("button", undefined, "Clear Preview");
    var cancelButton = buttonRow.add("button", undefined, "Cancel");
    var applyButton = buttonRow.add("button", undefined, "Apply to All");

    previewButton.onClick = function () {
        if (busy) return;
        busy = true;
        try {
            makePreview(offsetInput.text);
        } catch (e) {
            alert("Preview gagal:\n" + e.message);
        }
        busy = false;
    };

    clearButton.onClick = function () {
        clearPreview();
    };

    cancelButton.onClick = function () {
        clearPreview();
        dlg.close(0);
    };

    applyButton.onClick = function () {
        if (busy) return;

        var amount = Number(offsetInput.text);
        if (isNaN(amount) || amount <= 0) {
            alert("Masukkan offset lebih besar dari 0 pt.");
            return;
        }

        busy = true;
        clearPreview();

        var completed = 0;
        var errors = [];

        // Process each original independently.
        for (var i = 0; i < originals.length; i++) {
            try {
                var source = originals[i];
                var finalOffset = buildOffset(source, amount);

                // Place the generated offset directly behind its own original.
                finalOffset.move(source, ElementPlacement.PLACEAFTER);
                completed++;
            } catch (processError) {
                errors.push("Group " + (i + 1) + ": " + processError.message);
            }
        }

        // Restore the user's original selection.
        doc.selection = null;
        for (var j = 0; j < originals.length; j++) {
            try { originals[j].selected = true; } catch (restoreError) {}
        }

        app.redraw();
        busy = false;
        dlg.close(1);

        var summary = completed + " dari " + originals.length +
            " group berhasil diproses.";

        if (errors.length > 0) {
            summary += "\n\nAda group yang gagal:\n" + errors.join("\n");
        }

        alert(summary);
    };

    dlg.onClose = function () {
        clearPreview();
        app.redraw();
    };

    dlg.center();
    dlg.show();

})();
