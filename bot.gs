var SHEET = "Задача 2";

function checkBot() {
  var props = PropertiesService.getScriptProperties();
  var token = props.getProperty("TG_TOKEN");
  if (!token) throw new Error("Нет TG_TOKEN в свойствах скрипта");

  var offset = Number(props.getProperty("OFFSET") || "0");
  var url = "https://api.telegram.org/bot" + token + "/getUpdates?timeout=0&offset=" + offset;
  var data = JSON.parse(UrlFetchApp.fetch(url, { muteHttpExceptions: true }).getContentText());
  if (!data.ok) throw new Error(data.description || "telegram");

  var sheet = SpreadsheetApp.getActive().getSheetByName(SHEET);
  if (!sheet) throw new Error("Нет листа " + SHEET);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["Время", "Email", "Сообщение", "Кто написал"]);
  }

  var next = offset;
  for (var i = 0; i < data.result.length; i++) {
    var upd = data.result[i];
    next = upd.update_id + 1;
    var msg = upd.message;
    if (!msg) continue;
    var text = msg.text || "";
    var from = "";
    if (msg.from) from = msg.from.username ? "@" + msg.from.username : String(msg.from.id);
    var found = text.match(/[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}/gi);
    if (!found) {
      reply(token, msg.chat.id, "Не вижу почту. Пришлите адрес, я запишу его в таблицу.");
      continue;
    }
    var when = Utilities.formatDate(new Date(), "Europe/Moscow", "dd.MM.yyyy HH:mm");
    for (var j = 0; j < found.length; j++) {
      sheet.appendRow([when, found[j], text, from]);
    }
    reply(token, msg.chat.id, "Записала в таблицу: " + found.join(", "));
  }
  props.setProperty("OFFSET", String(next));
}

function reply(token, chatId, text) {
  UrlFetchApp.fetch("https://api.telegram.org/bot" + token + "/sendMessage", {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify({ chat_id: chatId, text: text }),
    muteHttpExceptions: true
  });
}
