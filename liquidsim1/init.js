const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

ctx.lineJoin = "round";

canvas.width = canvas.clientWidth;
canvas.height = canvas.clientHeight;

document.addEventListener('contextmenu', function(e) {
    e.preventDefault();
});

const h100 = canvas.height / 100;
const w100 = canvas.width / 100;
const ar = canvas.width / canvas.height;//16/9
const settings = {
    //misc
    gravity: new Vect(0, 0.005),
    waterCol: "rgb(27, 105, 183)",
    dt: 1,
    boundsSize: new Vect(40, 40),
};
settings.invDt = 1/settings.dt;
settings.halfBounds = Vect.div(settings.boundsSize, 2);


//assets lol
var assets = {

};

for(var i in assets) {
    let bob = new Image();
    bob.src = "assets/"+assets[i];
    assets[i] = bob;
}

const fonts = [
    {path: "assets/bytebounce-font/ByteBounce.ttf", name: "pixelFont"},
    //{path: "assets/lowerpixel-font/LowresPixel-Regular.otf", name: "pixelFontSmall"}
]

async function loadFont() {
    //font time
    try {
        // 1. Define the font face (Font Family Name, URL source)
        for(var i = 0; i < fonts.length; i ++) {
            let myFont = new FontFace(
                fonts[i].name,
                'url("' + fonts[i].path + '")'
            );

            let loadedFont = await myFont.load();
            document.fonts.add(loadedFont);
        }
        console.log("yay font worked");
    }
    catch(error) {
        console.error("uhhhh the fon't:" + error);
    }
};
loadFont();
