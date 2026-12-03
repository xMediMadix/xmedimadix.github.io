/* Gyakorló feladatok betöltése és ellenőrzése.
   A feladatok a data-tasks attribútumban megadott szövegfájlból jönnek, feladatonként négy sorral:
   cim$..., leiras$..., bemeno$..., valasz$... (a válaszban a sortörést a "\n" karakterpár jelöli). */
(function () {
    "use strict";
    var root = document.getElementById("tasks");
    if (!root) return;

    function field(line) { return (line || "").replace(/\r$/, "").split("$").slice(1).join("$"); }

    function createTask(title, description, files, answer) {
        var number = title.split(".").shift();
        var task = document.createElement("article");
        task.className = "task";

        var h = document.createElement("h2");
        h.textContent = title;
        task.appendChild(h);

        var desc = document.createElement("div");
        desc.innerHTML = description;
        task.appendChild(desc);

        var file = document.createElement("p");
        file.className = "task-files";
        file.innerHTML = files;
        task.appendChild(file);

        var label = document.createElement("label");
        label.htmlFor = "textarea" + number;
        label.textContent = "Írd/másold be a megfelelő eredményt az alábbi mezőbe:";
        task.appendChild(label);

        var textarea = document.createElement("textarea");
        textarea.id = "textarea" + number;
        textarea.rows = 4;
        textarea.spellcheck = false;
        task.appendChild(textarea);

        var row = document.createElement("div");
        row.className = "task-check";
        var button = document.createElement("button");
        button.type = "button";
        button.className = "btn";
        button.textContent = "Ellenőrzés";
        var result = document.createElement("span");
        result.className = "task-result";
        result.setAttribute("role", "status");
        row.appendChild(button);
        row.appendChild(result);
        task.appendChild(row);

        /* A beírt válasz végi whitespace nem számít, minden más karakter igen */
        var expected = answer.split("\\n").join("\n").trim();
        button.addEventListener("click", function () {
            var ok = textarea.value.replace(/\r/g, "").trim() === expected;
            result.dataset.state = ok ? "ok" : "bad";
            result.textContent = ok ? "Szép munka!" : "Ajjaj, valami hiba van!";
        });
        textarea.addEventListener("input", function () { result.textContent = ""; });

        root.appendChild(task);
    }

    fetch(root.dataset.tasks)
        .then(function (res) {
            if (!res.ok) throw new Error(res.status);
            return res.text();
        })
        .then(function (text) {
            var lines = text.split("\n");
            for (var i = 0; i + 3 < lines.length; i += 4) {
                if (!lines[i].trim()) continue;
                createTask(field(lines[i]), field(lines[i + 1]), field(lines[i + 2]), field(lines[i + 3]));
            }
        })
        .catch(function () {
            var p = document.createElement("p");
            p.textContent = "A feladatokat nem sikerült betölteni. Helyi megnyitásnál a böngésző letiltja a fájl beolvasását, webszerverről megnyitva működik.";
            root.appendChild(p);
        });
})();
