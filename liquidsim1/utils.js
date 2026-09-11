

var cam = {
    pos: new Vect(0,0),
    scale: h100*7,//each 1 global u is equal to x screen px
    targetScale: h100 / 6,
    toScreen: function(global) {
        return new Vect(
            canvas.width / 2 + (global.x - this.pos.x) * this.scale,
            canvas.height/ 2 + (global.y - this.pos.y) * this.scale,
        );
    },
    toGlobal: function(screen) {
        return new Vect(
            (screen.x - canvas.width / 2) / this.scale + this.pos.x,
            (screen.y - canvas.height / 2) / this.scale + this.pos.y
        );
    },
    drawRect(gpos, gsize) {
        var pos = cam.toScreen(gpos);
        ctx.fillRect(pos.x, pos.y, gsize.x*cam.scale,gsize.y*cam.scale);
        ctx.strokeRect(pos.x, pos.y, gsize.x*cam.scale,gsize.y*cam.scale);
    }
};

//mouse shenanigan
var mouse = {
    x: 0,
    y: 0,
    px: 0,
    py: 0,
    buttons: {}
};
function handleMousePress(e) {
    mouse.buttons[e.button] = [true, true];//pressed, justPressed
    console.log(Particle.calcDensity(cam.toGlobal(mouse)));
    console.log("grad:", Particle.calcPressureForce(cam.toGlobal(mouse)));
    /*
    */
}
function handleMouseMove(e) {
    mouse.x = (e.clientX - canvas.offsetLeft) * canvas.width/canvas.offsetWidth;
    mouse.y = (e.clientY - canvas.offsetTop) * canvas.height/canvas.offsetHeight;
}
function handleMouseRelease(e) {
    if(mouse.buttons[e.button]) {
        mouse.buttons[e.button] = [false, false];//pressed, justReleased
    }
}
function handleMouseScroll(e) {
    let mouseCenterOffset = Vect.sub(mouse, cam.toScreen(cam.pos));//:sob:
    cam.pos.add(Vect.div(mouseCenterOffset, cam.scale));
    cam.scale *= Math.exp(-e.deltaY/1000);
    cam.pos.sub(Vect.div(mouseCenterOffset, cam.scale));
    e.preventDefault();
}
function resetMouse() {
    mouse.px = mouse.x;
    mouse.py = mouse.y;
}
canvas.addEventListener("mousedown", handleMousePress   );
canvas.addEventListener("mousemove", handleMouseMove    );
canvas.addEventListener("mouseup",   handleMouseRelease );
canvas.addEventListener("wheel",     handleMouseScroll  );
document.body.addEventListener("mousedown", () => {//ploy
    /*
    if(audioCtx.state === 'suspended') {
        console.log("resume audioctx");
        audioCtx.resume();
    }
    */
});

//hash function for literally just the floorboards
//hash function for setseed for um testing
function mulberry32(a) {
  return function(b) {
    let t = a + b*0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
}

const hashSeed = (Math.random()*2**32)>>>0;
function hash(seed) {
    let t = hashSeed + seed*0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
}

//var seed = 150;//setseed
var seed = (Math.random()*2**32)>>>0;
const getRand = mulberry32(seed)

//very yes functions
var distRectToPoint = function(tl, br, p) {
    var x = Math.min(br.x, Math.max(tl.x, p.x));
    var y = Math.min(br.y, Math.max(tl.y, p.y));

    var dx = x - p.x,
        dy = y - p.y;

    return [Math.sqrt(dx * dx + dy * dy), new Vect(x, y)];
};
var sqrDistRectToPoint = function(tl, br, p) {
    var x = Math.min(br.x, Math.max(tl.x, p.x));
    var y = Math.min(br.y, Math.max(tl.y, p.y));

    var dx = x - p.x,
        dy = y - p.y;

    return [dx * dx + dy * dy, new Vect(x, y)];
};
var IsPointInAABB = function(point, pos, size) {
    return point.x > pos.x && point.x < pos.x + size.x &&
            point.y > pos.y && point.y < pos.y + size.y;
};
var AABBCollide = function(p1, s1, p2, s2) {
    //no i didn't take this from the internet i logicked this into existance
    return p1.x + s1.x > p2.x && p1.x < p2.x + s2.x && p1.y + s1.y > p2.y && p1.y < p2.y + s2.y;
}
var fillArr = function([r, g, b]) {
    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;//waoooo
}
var limit = function(n, minV, maxV) {//limits float between a max and min
    return Math.max(Math.min(n, maxV), minV);
}
var lerp = function(a, b, t) {
    return a + (b - a) * t;
}
var sqrDist = function(x, y, x2, y2) {
    return (x - x2) * (x - x2) + (y - y2) * (y - y2);
}
var dist = function(x, y, x2, y2) {
    return Math.sqrt(sqrDist(x, y, x2, y2));
}
var lerpArr = function(a, b, t) {
    var out = [];
    for(var i = 0; i < a.length; i ++) {
        out.push(lerp(a[i], b[i], t));
    }
    return out;
};
var chooseWithWeighting = function(arr) {
    var rand = getRand();
    for(var i = 0; i < arr.length; i ++) {
        rand -= arr[i][1];
        if(rand <= 0) {
            return arr[i][0];
        }
    }
};
var frictionDT = function (friction, dt) {//gives you the friction mult for any normal friction mult and dt
    return Math.exp(Math.log(friction) * dt);
}

function drawImgWithHue(img, hue, rect, shouldReturn) {//rect is an array with x,y,w,h
    var bob = new OffscreenCanvas(rect[2], rect[3]);
    var bctx = bob.getContext("2d");
    bctx.imageSmoothingEnabled = false;//make my sad pixel art less sad (it still suck)

    // 1. Draw original image
    bctx.drawImage(img, 0, 0, rect[2], rect[3]);

    // 2. just draw over it idk at this point
    bctx.globalCompositeOperation = 'source-atop';
    bctx.fillStyle = `hsl(${hue}, 100%, 50%)`; // Target hue
    bctx.fillRect(0, 0, rect[2], rect[3]);

    //do shenanigans to make it like the same luminosity-ish
    bctx.globalCompositeOperation = 'luminosity';
    bctx.drawImage(img, 0, 0, rect[2], rect[3]);
    
    bctx.globalCompositeOperation = 'screen';
    bctx.fillStyle = `hsl(${hue}, 100%, 20%)`; // Target hue
    bctx.fillRect(0, 0, rect[2], rect[3]);
    
    
    bctx.globalCompositeOperation = 'destination-in';
    bctx.drawImage(img, 0, 0, rect[2], rect[3]);

    if(shouldReturn) {
        return [bob, bctx];
    }
    else {
        ctx.drawImage(bob, rect[0], rect[1]);
    }
}

function drawImgWithColor(img, col, sx, sy, sw, sh, x, y, w, h) {
    var bob = new OffscreenCanvas(w, h);
    var bctx = bob.getContext("2d");
    bctx.imageSmoothingEnabled = false;//make my sad pixel art less sad (it still suck)
    bctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);//draw original img
    bctx.globalCompositeOperation = "source-atop";
    bctx.fillStyle = col;
    bctx.fillRect(0, 0, w, h);
    ctx.drawImage(bob, x, y);
}

function drawGrayedImage(img, sx, sy, sw, sh, x, y, w, h) {
    var bob = new OffscreenCanvas(w, h);
    var bctx = bob.getContext("2d");
    bctx.imageSmoothingEnabled = false;//make my sad pixel art less sad (it still suck)
    bctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);//draw original img
    bctx.globalCompositeOperation = "source-atop";
    bctx.fillStyle = "rgba(48, 48, 48, 0.3)";
    bctx.fillRect(0, 0, w, h);
    ctx.drawImage(bob, x, y);
}

//display functions
var quadBezier = function(ctx, x1, y1, x2, y2, x3, y3) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(x2, y2, x3, y3);
    ctx.stroke();
}
var rect = function(ctx, x, y, w, h, fill, stroke) {
    /*
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    if(fill)    ctx.fill();
    if(stroke)  ctx.stroke();
    ctx.closePath();
    */
    if(fill)     ctx.fillRect(x,y,w,h);
    if(stroke) ctx.strokeRect(x,y,w,h);
}
var circle = function(ctx, x, y, s) {
    ctx.beginPath();
    ctx.arc(x, y, s, 0, Math.PI * 2);
    ctx.closePath();
};
function fill(r,g,b) {
    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
}
var fillCircle = function(ctx, pos, s, r,g,b, isStroke, isFill=true) {
    fill(r,g,b);
    circle(ctx, pos.x, pos.y, s);
    if(isFill) ctx.fill();
    if(isStroke) ctx.stroke();
}
var triangle = function(ctx, x, y, x2, y2, x3, y3) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.closePath();
};
function getTilesheetPos(walkCycle, dir) {
    return dir.x=== 1? new Vect(10 + walkCycle % 2, 0):
        dir.x===-1? new Vect(4  + walkCycle % 2, 0):
        dir.y=== 1? new Vect(     walkCycle,     0):
        dir.y===-1? new Vect(6  + walkCycle,     0):
        new Vect(0,0);
}
//easing functions (https://easings.net)
var easings = {
    easeOutQuad: (x) => {
        return 1 - (1 - x) * (1 - x);
    },
    easeOutSine: (x) => {
        return Math.sin((x * Math.PI) / 2);
    },
    easeInQuad: (x) => {
        return x * x;
    },
    easeInQuart: (x) => {
        return x * x * x * x;
    },
    easeInOutQuad: (x) => {
        return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
    },
    easeOutBack: (x) => {
        const c1 = 1.70158;
        const c3 = c1 + 1;

        return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
    }
};
var keys = {};
var justPressed = {};
var stupidPersonMode = false;
keys.handleKeyDown = function(e) {
    var k = e.key.toLowerCase();

    if(!keys[k]) {
        keys[k] = true;
        justPressed[k] = true;
        /*
        if(k === "control") {
            switchState("upgrade");
        }
        */
    }
    if(e.ctrlKey) {
        if(k === "x") {
            e.preventDefault();
            stupidPersonMode = !stupidPersonMode;
            window.alert(stupidPersonMode? "browser will prompt you if you try to reload (turn off with Ctrl. + x)": "reload prompting mode disabled");
        }
        if(k === "l") {
            e.preventDefault();
            var levelCode = window.prompt("Paste level code?");
            if(levelCode) {
                console.log(levelCode);
                var nextFreeIdx = 3;
                if(window.confirm("Save to specific level idx (y) or save to new level (n)?")) {
                    var thingIdx = window.prompt("Level idx to save to:");
                    if(thingIdx) {
                        nextFreeIdx = thingIdx;
                    }
                    else {
                        alert("Invalid level id - cancelled! :0");
                        return;
                    }
                }
                else {
                    let lim = 300;
                    while(--lim > 0) {
                        if(!customLevels[nextFreeIdx]) {
                            break;
                        }
                        nextFreeIdx ++;
                    }
                }
                customLevels[nextFreeIdx] = levelCode;
                window.localStorage.setItem("grapple-game-custom-levels", JSON.stringify(customLevels));
                alert("Successfully loaded into level " + nextFreeIdx + "! Make sure to also back up your custom levels somewhere else because they will die if you shut down / restart your device.");
            }
            else {
                alert("Cancelled!");
            }
        }
        if(k === "k") {
            e.preventDefault();
            var levelIdx = window.prompt("Type level number to delete");
            if(levelIdx) {
                if(customLevels[levelIdx]) {
                    if(window.confirm("Are you sure you want to delete level " + levelIdx + "?")) {
                        delete customLevels[levelIdx];
                        window.localStorage.setItem("grapple-game-custom-levels", JSON.stringify(customLevels));
                        alert("Deleted level " + levelIdx);
                    }
                    else {
                        alert("Cancelled! :D");
                    }
                }
                else {
                    alert("Couldn't find level (it either doesn't exist or is a default level.)");
                }
            }
            else {
                alert("Cancelled! :3");
            }
        }
        if(k === "r" && stupidPersonMode && !confirm("are you sure ya wanna reload") && stupidPersonMode) {
            e.preventDefault();
        }
    }
    if(k === "p") {
        /*
        var log = "var platforms = [\n";
        for(var i = 0; i < platforms.length; i ++) {
            let p = platforms[i].pos;
            let s = platforms[i].size;
            log += `\tnew Platform(new Vect(${p.x}, ${p.y}), new Vect(${s.x}, ${s.y}), "${platforms[i].type}"),\n`;
        }
        log += "];";
        console.log(log);
        */
        var log = "";
        var allPlatforms = platforms.concat(...platformDecorationLayers);
        for(var i = 0; i < allPlatforms.length; i ++) {
            let p = allPlatforms[i].pos;
            let s = allPlatforms[i].size;
            log += `${(p.x).toString(36)}/${p.y.toString(36)}/${s.x.toString(36)}/${s.y.toString(36)}/${Platform.types.indexOf(allPlatforms[i].type).toString(36)}`;
            if(i !== allPlatforms.length - 1) {
                log += "|";
            }
        }
        console.log(log);

        let good = true;
        try {
            navigator.clipboard.writeText(log);
        }
        catch(error) {
            good = false;
            console.error(error);
        }
        if(good) {
            alert("Copied to clipboard!");
        }
    }
};
keys.handleKeyUp = function(e) {
    var k = e.key.toLowerCase();
    keys[k] = false;
};
document.body.addEventListener("keydown", keys.handleKeyDown);
document.body.addEventListener("keyup", keys.handleKeyUp);


function getInput(inputName, isJustPressed) {
    try {
        if(isJustPressed) {
            return inputName === "mouseLeft"? mouse.buttons[0][1]:
                inputName === "mouseRight"? mouse.buttons[2][1]:
                inputName === "mouseMiddle"? mouse.buttons[1][1]:
                inputName === "space"? !!justPressed[" "]:
                !!justPressed[inputName];
        }
        else {
            return inputName === "mouseLeft"? mouse.buttons[0][0]:
                inputName === "mouseRight"? mouse.buttons[2][0]:
                inputName === "mouseMiddle"? mouse.buttons[1][0]:
                inputName === "space"? !!keys[" "]:
                !!keys[inputName];
        }
    }
    catch(err) {
        return false;
    }
}