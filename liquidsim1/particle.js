class Particle {
    static size = 0.1;
    static bounciness = 0.4;
    static thingGrid = new Map();
    static thingGridWidth = 256;
    static getThingGridPos = (pos) => {
        return Math.floor(pos.x/this.smoothDst) + Math.floor(pos.y/this.smoothDst) * this.thingGridWidth;
    }
    static getNeighbors(pos) {
        let thingPos = this.getThingGridPos(pos);
        let all = [];
        for(let x = -1; x <= 1; x ++) {
            for(let y = -1; y <= 1; y ++) {
                let offsetted = thingPos + x + y * this.thingGridWidth;
                if(this.thingGrid.has(offsetted)) {
                    all = all.concat(this.thingGrid.get(offsetted));
                }
            }
        }
        return all;
    }

    static targetDensity = 0.4;
    static pressureMult = 0.1;
    static densityToPressure = (density) => {
        return (this.targetDensity - density) * this.pressureMult;
    }
    static calcSharedPressure = (d1, d2) => {
        let pressure1 = this.densityToPressure(d1);
        let pressure2 = this.densityToPressure(d2);
        return (pressure1 + pressure2) / 2;
    }
    
    static spacing = 0.1;

    static smoothDst = 1.5;

    static smoothFunc = (dst) => {
        if(dst>this.smoothDst) return 0;
        let value = this.smoothDst-dst;
        return value * value * value * this.invSmoothFuncVolume;//cube
    }
    static smoothFuncDerivative = (dst) => {
        if(dst>this.smoothDst) return 0;
        let value = this.smoothDst-dst;
        return -3 * value * value * this.invSmoothFuncVolume;//derivative shenanigan
    }
    static tempFunc = (dst) => {
        let step = 0.00001;
        let val1 = this.smoothFunc(dst);
        let val2 = this.smoothFunc(dst+step);
        return (val2-val1)/step;
    }
    static calcDensity = (pos, mass=1, id) => {
        let density = 0;

        let neighbors = this.getNeighbors(pos);
        let sqrDist;
        let dst;
        for(let i = 0; i < neighbors.length; i ++) {
            if(i === id) continue;
            sqrDist = Vect.sqrDist(pos, neighbors[i].futurePos);
            if(sqrDist > this.smoothDst * this.smoothDst) continue;
            dst = Math.sqrt(sqrDist);
            density += this.smoothFunc(dst) * mass;//mass*influence
        }

        return density;
    }
    static calcPressureForce = (pos, mass=1, density, id) => {
        let gradient = new Vect();

        let neighbors = this.getNeighbors(pos);
        let diff;
        let dst;
        let sqrDist;
        for(let i = 0; i < neighbors.length; i ++) {
            if(i === id) continue;
            sqrDist = Vect.sqrDist(pos, neighbors[i].futurePos);
            if(sqrDist > this.smoothDst * this.smoothDst) continue;
            dst = Math.sqrt(sqrDist);
            diff = Vect.sub(pos, neighbors[i].futurePos);
            gradient.add(Vect.mult(
                diff,
                this.calcSharedPressure(density, neighbors[i].density) *
                this.smoothFuncDerivative(dst) *
                mass / neighbors[i].density / dst
            ));//mass*influence
        }

        return gradient;
    }
    constructor(pos=new Vect(), vel=new Vect(), mass=1) {
        this.pos = Vect.get(pos);
        this.futurePos = Vect.get(pos);
        this.vel = Vect.get(vel);
        this.accel = new Vect();
        this.mass = mass;
        this.density = 0;
    }

    applyAcc(accel) {
        this.accel.add(accel);//do f=ma later (less division)
    }

    addToGrid(id) {
        let pos = Particle.getThingGridPos(this.futurePos);
        if(!Particle.thingGrid.has(pos)) {
            Particle.thingGrid.set(pos, [this]);
        }
        else {
            Particle.thingGrid.get(pos).push(this);
        }

        //shenaniganery
        this.density = Particle.calcDensity(this.futurePos, 1, id);
    }

    update(id) {
        this.applyAcc(settings.gravity);

        this.vel.add(Vect.mult(this.accel, settings.invDt / this.mass));//f=ma
        this.futurePos.set(Vect.add(this.pos, Vect.mult(this.vel, 4)));
        this.accel.set(0,0);
    }

    move(id) {
        this.pos.add(Vect.mult(this.vel,   settings.invDt));

        this.handleBounds();
    }

    applyPressureForce(id) {
        let force = Particle.calcPressureForce(this.futurePos, 1, this.density, id);
        this.applyAcc(Vect.div(force, this.density));
    }

    handleBounds() {
        if(Math.abs(this.pos.x) > settings.halfBounds.x - Particle.size) {
            this.pos.x = Math.sign(this.pos.x) * (settings.halfBounds.x-Particle.size);
            this.vel.x *= -Particle.bounciness;
        }
        if(Math.abs(this.pos.y) > settings.halfBounds.y - Particle.size) {
            this.pos.y = Math.sign(this.pos.y) * (settings.halfBounds.y-Particle.size);
            this.vel.y *= -Particle.bounciness;
        }
    }

    display(id, col) {
        /*
        let pos = cam.toScreen(this.futurePos);
        ctx.fillStyle = "green";
        circle(ctx, pos.x, pos.y, cam.scale * Particle.size);
        ctx.fill();
        */
        let pos = cam.toScreen(this.pos);
        if(col) {
            ctx.fillStyle = col;
        }
        else {
            ctx.fillStyle = `hsl(${Math.max(0, 214 - this.vel.sqrMag()*1500)}, 74%, 46%)`;
        }
        circle(ctx, pos.x, pos.y, cam.scale * Particle.size);
        ctx.fill();
    }

    static spawnParticles(width, height) {
        let spacing = Particle.size * 2 + Particle.spacing;
        let startX = -(width-1)/2 * spacing;
        let startY = -(height-1)/2 * spacing;
        for(let i = 0; i < width; i ++) {
            for(let j = 0; j < height; j ++) {
                particles.push(new Particle({
                    x: startX + i * spacing,
                    y: startY + j * spacing
                }));
            }
        }
    }
    static spawnRandomParticles(num) {
        //spawn them in the bounds
        let thing = new Vect(
            settings.halfBounds.x - Particle.size,
            settings.halfBounds.y - Particle.size
        );
        for(let i = 0; i < num; i ++) {
            particles.push(new Particle({
                x: lerp(-thing.x, thing.x, Math.random()),
                y: lerp(thing.y/2, thing.y, Math.random())
            }));
        }
    }
}

(function() {
    let rad = Particle.smoothDst;
    let smoothFuncVolume = Math.PI/2 * rad*rad*rad*rad*rad;//it's supposed to be pi * s^4 / 2 but fsr this works so yay
    Particle.invSmoothFuncVolume = 1 / smoothFuncVolume;
})();

var particles = [];
//Particle.spawnParticles(50, 50);
Particle.spawnRandomParticles(3000);

function thingAllParticles(thing) {
    for(var i = 0; i < particles.length; i ++) {
        particles[i][thing](i);
    }
}
function runParticles() {
    Particle.thingGrid.clear();
    thingAllParticles("update");
    thingAllParticles("addToGrid");
    thingAllParticles("applyPressureForce");
    thingAllParticles("move");
    thingAllParticles("display");
}

function drawBounds() {
    ctx.strokeStyle = "white";
    ctx.lineWidth = 0.2*cam.scale;
    let pos = cam.toScreen(Vect.mult(settings.halfBounds, -1));
    rect(
        ctx,
        pos.x - ctx.lineWidth/2,
        pos.y - ctx.lineWidth/2,
        settings.boundsSize.x * cam.scale + ctx.lineWidth,
        settings.boundsSize.y * cam.scale + ctx.lineWidth,
        false, true
    );
}

function dragMouse() {
    if(getInput("mouseLeft")) {
        //pan
        cam.pos.x -= (mouse.x - mouse.px) / cam.scale;
        cam.pos.y -= (mouse.y - mouse.py) / cam.scale;
    }
}