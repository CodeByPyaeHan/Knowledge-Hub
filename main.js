const { app, BrowserWindow } = require("electron");
const path = require("path");

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 720,
    // IQ Board အတွက် App ကို Screen အပြည့်ဖွင့်ပေးမယ်
    fullscreen: true,
    icon: path.join(__dirname, "public/knowledgehub.ico"),
    // အပေါ်က Menu bar (File, Edit) တွေကို ဖျောက်မယ်
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      webSecurity: false,
    },
  });

  // အရေးကြီးဆုံးနေရာ - Build ထွက်လာမယ့် index.html ကို ခေါ်ခိုင်းတာပါ
  win.loadFile(path.join(__dirname, "dist/index.html"));
}

// IQ Board ရဲ့ Touch screen မှာ Virtual Keyboard ပေါ်အောင် လုပ်ပေးတာပါ
app.commandLine.appendSwitch("enable-virtual-keyboard");

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
