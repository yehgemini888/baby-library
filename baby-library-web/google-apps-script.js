// 1. Copy this code into a new Google Apps Script project (Extensions > Apps Script in your Google Sheet)
// 2. Deploy as Web App
// 3. Access: "Anyone"
// 4. Copy the URL and paste it into src/services/api.ts

function doGet(e) {
  return handleRequest(e);
}

function doPost(e) {
  return handleRequest(e);
}

function handleRequest(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(10000);

  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    
    // Initial Setup if empty
    if (headers[0] === "") {
       sheet.appendRow(["id", "title", "icon", "status", "readCount", "lastReadDate"]);
       return ContentService.createTextOutput(JSON.stringify({ status: "initialized" })).setMimeType(ContentService.MimeType.JSON);
    }

    const action = e.parameter.action;
    
    if (action === "getBooks") {
      const rows = sheet.getDataRange().getValues();
      const data = [];
      // Skip header
      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        if(!row[0]) continue;
        data.push({
          id: row[0],
          title: row[1],
          icon: row[2],
          status: row[3],
          readCount: parseInt(row[4] || 0),
          lastReadDate: row[5]
        });
      }
      return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
    }
    
    else if (action === "addBook") {
      const data = JSON.parse(e.postData.contents);
      sheet.appendRow([data.id, data.title, data.icon, "unread", 0, ""]);
      return ContentService.createTextOutput(JSON.stringify({ status: "success" })).setMimeType(ContentService.MimeType.JSON);
    }
    
    else if (action === "markRead") {
      const data = JSON.parse(e.postData.contents);
      const rows = sheet.getDataRange().getValues();
      for (let i = 1; i < rows.length; i++) {
        if (rows[i][0] == data.id) {
           const currentCount = parseInt(rows[i][4] || 0);
           sheet.getRange(i + 1, 4).setValue("read");
           sheet.getRange(i + 1, 5).setValue(currentCount + 1);
           sheet.getRange(i + 1, 6).setValue(new Date().toISOString());
           break;
        }
      }
      return ContentService.createTextOutput(JSON.stringify({ status: "success" })).setMimeType(ContentService.MimeType.JSON);
    }

    else if (action === "resetStatus") {
      const data = JSON.parse(e.postData.contents);
      const rows = sheet.getDataRange().getValues();
      for (let i = 1; i < rows.length; i++) {
        if (rows[i][0] == data.id) {
           sheet.getRange(i + 1, 4).setValue("unread");
           break;
        }
      }
      return ContentService.createTextOutput(JSON.stringify({ status: "success" })).setMimeType(ContentService.MimeType.JSON);
    }

    return ContentService.createTextOutput(JSON.stringify({ error: "Invalid action" })).setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ error: err.toString() })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
