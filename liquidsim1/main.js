function frame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    runParticles();
    drawBounds();
    dragMouse();
    resetMouse();
    

    let globalMouse = cam.toGlobal(mouse);

    let thingDst = 5;
    for(var i = 0; i < particles.length; i ++) {
        if(Vect.sqrDist(globalMouse, particles[i].pos) < thingDst*thingDst) {

            if(getInput("mouseRight")) {
                let diff = Vect.sub(particles[i].pos, globalMouse);
                let dst = diff.mag();
                let force = dst / thingDst;
                diff.mult(force/dst*0.05 * (getInput("control")? -1: 1));
                particles[i].applyAcc(diff);
                particles[i].display(i, `rgb(${force*255},0,0)`);
            }
        }
    }
    ctx.lineWidth = 0.2 * cam.scale;
    fillCircle(ctx, mouse, thingDst*cam.scale, 50, 50, 50, true, false);
    window.requestAnimationFrame(frame);
}
window.requestAnimationFrame(frame);

