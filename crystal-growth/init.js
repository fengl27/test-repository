const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
/*
canvas.height = 800;
canvas.width = Math.round(canvas.height * canvas.clientWidth / canvas.clientHeight);
*/
canvas.width = canvas.clientWidth;
canvas.height = canvas.clientHeight;
ctx.fillStyle = "black";
ctx.fillRect(0, 0, canvas.width, canvas.height);

var imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
var colImgData = new ImageData(canvas.width, canvas.height);
/*
for(var i = 0; i < imgData.data.length; i += 4) {
    imgData.data[i] = Math.random() > 0.8? 255: 0;
}
*/
ctx.putImageData(imgData, 0, 0);