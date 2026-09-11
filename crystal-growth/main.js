let colorDiffAmt = 3;
var running = true;
var frameCount = 0;
function getPixel(imgData, x, y, off=0) {
    let id = getIdx(imgData, x, y);
    return imgData.data[id+off];
}
function getIdx(imgData, x, y) {
    x = Math.max(Math.min(x, imgData.width-1), 0);
    y = Math.max(Math.min(y, imgData.height-1), 0);
    return 4 * (x + y * imgData.width);
}
function setPixel(imgData, x, y, r, g, b, a=255) {
    let id = y === null? x: getIdx(imgData, x, y);
    imgData.data[id  ] = r;
    imgData.data[id+1] = g;
    imgData.data[id+2] = b;
    imgData.data[id+3] = a;
}

document.body.addEventListener("keydown", e => {
    if(e.key === "p") {
        running = !running;
        console.log(running);

        if(running) {
            canvas.style.filter = "blur(1px) contrast(110%) url(#sharpen)";
        }
        else {
            canvas.style.filter = "none";
        }
    }
});
canvas.addEventListener("mousedown", (e) => {
    let mx = e.clientX * canvas.width / canvas.clientWidth;
    let my = e.clientY * canvas.height / canvas.clientHeight;
    setPixel(imgData, Math.floor(mx), Math.floor(my), 255, 0, 1);
    setPixel(colImgData, Math.floor(mx), Math.floor(my), rand(55,200),rand(55,200),rand(55,200));
});
let neighborOffsets = [
    -1, -1,
    0, -1,
    1, -1,
    1, 0,
    1, 1,
    0, 1,
    -1, 1,
    -1, 0
];
function getNeighborCount(imgData, x, y, id) {
    let count = 0;
    if(!id) id = 4*(x+y*imgData.width);
    for(let i = 0; i < neighborOffsets.length; i += 2) {
        //if(getPixel(imgData, x+neighborOffsets[i], y+neighborOffsets[i+1])) {
        if(imgData.data[id + 4*(neighborOffsets[i] + neighborOffsets[i+1]*imgData.width)]) {
            count ++;
        }
    }
    return count;
}
function getNeighborSum(imgData, x, y, id) {
    let count = 0;
    if(!id) id = 4*(x+y*imgData.width);
    for(let i = 0; i < neighborOffsets.length; i += 2) {
        count += imgData.data[id + 4*(neighborOffsets[i] + neighborOffsets[i+1]*imgData.width)];
    }
    return count/255;
}
function lerp(a, b, t) {
    return a + (b - a) * t;
}
function rand(min, max) {
    return Math.random() * (max - min) + min;
}
function isInRange(num, min, max) {
    return num >= min && num <= max;
}
function runSim() {
    var nextImgData = new ImageData(imgData.data.slice(), canvas.width, canvas.height);

    let idx = 0;
    for(let y = 0; y < canvas.height; y ++) {
        for(let x = 0; x < canvas.width; x ++) {
            if((idx + frameCount) % 2 === 0) continue; //idk if this helps with lag (probably tho)
            let value = imgData.data[idx];
            if(value > 253) {
                let neighbors = getNeighborSum(imgData, 0, 0, idx);
                let cool = false;
                for(let xOff = -1; xOff <= 1; xOff ++) {
                    for(let yOff = -1; yOff <= 1; yOff ++) {
                        if((xOff !== 0 || yOff !== 0) && (value - getPixel(imgData, x + xOff, y + yOff) > 150)) {
                            let newIdx = idx + 4 * (xOff + yOff * canvas.width);
                            //do the neighboring
                            //let chance = 0.8;
                            let neighborCount = getNeighborSum(imgData, 0, 0, newIdx);
                            //let chance = neighborCount > 5? 0.25: neighborCount/8 * 0.1;
                            let chance = neighbors > 6 || neighborCount > 6? 0.25: lerp(0.3, 1, neighborCount / 8) * 0.06;
                            //let chance = 0.1 * (getNeighborCount(imgData, null, null, newIdx) > 1? 0: 1);
                            //let chance = 0.045 * (getNeighborCount(imgData, x + xOff, y + yOff) > 5? 5: 1);
                            if(xOff && yOff) chance *= 0.7;//diagonals
                            
                            if(imgData.data[idx+1]-1 === xOff || imgData.data[idx+2]-1===yOff) {
                                chance *= 5;
                            }
                            
                            if(Math.random() < chance) {
                                setPixel(nextImgData, newIdx, null, 255, 1+xOff, 1+yOff);
                                let r = colImgData.data[idx  ] + rand(-colorDiffAmt, colorDiffAmt),
                                    g = colImgData.data[idx+1] + rand(-colorDiffAmt, colorDiffAmt),
                                    b = colImgData.data[idx+2] + rand(-colorDiffAmt, colorDiffAmt);
                                setPixel(colImgData, newIdx, null, r, g, b);
                                cool = true;
                                break;
                            }
                        }
                    }
                }
                /*
                if(neighbors === 3 || (neighbors === 2 && getPixel(imgData, x, y))) {
                    let idx = getIdx(nextImgData, x, y);
                    nextImgData.data[idx] = 255;
                    nextImgData.data[idx + 1] = 255;
                    nextImgData.data[idx + 2] = 255;
                    nextImgData.data[idx + 3] = 255;
                }
                */
                if(cool) {
                    setPixel(nextImgData, idx, null, 250, 0, 0);
                }
            }
            else if(isInRange(value, 200, 205) && isInRange(getNeighborSum(imgData, null, null, idx), 5, 7.5)) {//hole-filler
                for(let i = 0; i < neighborOffsets.length; i += 2) {
                    let newIdx = idx + 4 * (neighborOffsets[i] + neighborOffsets[i+1] * canvas.width);
                    if(imgData.data[newIdx] < value-100) {
                        setPixel(nextImgData, newIdx, null, value-1, 1, 1);
                        /*
                        setPixel(colImgData, x+neighborOffsets[i], y+neighborOffsets[i+1],
                            colImgData.data[idx  ] + rand(-3, 3),
                            colImgData.data[idx+1] + rand(-3, 3),
                            colImgData.data[idx+2] + rand(-3, 3),
                        );
                        */
                        let r = colImgData.data[idx  ] + rand(-2, 2),
                            g = colImgData.data[idx+1] + rand(-2, 2),
                            b = colImgData.data[idx+2] + rand(-2, 2);
                        setPixel(colImgData, newIdx, null, r, g, b);
                        break;
                    }
                }
            }
            if(value>0 && Math.random() < 0.14) {
                value --;
                nextImgData.data[idx] = value;
                /*
                if(isInRange(value, 1, 5)) {
                    setPixel(colImgData, idx, null, 255, 128, 0);
                }
                else {
                */
                colImgData.data[idx + 3] = value;
                //}
            }
            
            idx += 4;
        }
    }
    let id = getIdx(imgData, Math.floor(imgData.width/4), Math.floor(imgData.height/3));
    if(imgData.data[id] === 0) {
        setPixel(nextImgData, id, null, 255, 0, 1);
        setPixel(colImgData, id, null, rand(55,200),rand(55,200),rand(55,200));
        setPixel(nextImgData, id+4, null, 255, 0, 1);
        setPixel(colImgData, id+4, null, rand(55,200),rand(55,200),rand(55,200));
    }
    imgData = nextImgData;
}
function frame() {
    if(running) {
        runSim();
    }
    ctx.putImageData(colImgData, 0, 0);
    frameCount ++;
    window.requestAnimationFrame(frame);
}
window.requestAnimationFrame(frame);