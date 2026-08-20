const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

let W = innerWidth;
let H = innerHeight;

function resize() {
    W = canvas.width = innerWidth;
    H = canvas.height = innerHeight;
}

addEventListener("resize", resize);
resize();

let gameRunning = false;
let gameMode = "arena";
let mobile = false;

let player = {
    x: 0,
    y: 0,
    health: 100,
    ammo: 12,
    reserve: 60,
    kills: 0,
    weapon: "Blaster"
};

let weapons = {
    "Blaster": {
        damage: 40,
        ammo: 12,
        range: 500
    },

    "Rifle": {
        damage: 25,
        ammo: 30,
        range: 700
    },

    "Steel Blade": {
        damage: 9999,
        ammo: Infinity,
        range: 100
    }
};

let enemies = [];
let keys = {};
let timeLeft = 120;
let unlimitedTime = false;

document.addEventListener("keydown", e => {

    keys[e.key.toLowerCase()] = true;

    if (e.key.toLowerCase() === "r") {
        reload();
    }

    if (e.key.toLowerCase() === "s" && gameMode === "private") {
        togglePrivateInfo();
    }
});

document.addEventListener("keyup", e => {
    keys[e.key.toLowerCase()] = false;
});

function hideEverything() {

    document.getElementById("menu").classList.add("hidden");
    document.getElementById("privateMenu").classList.add("hidden");
    document.getElementById("lobby").classList.add("hidden");
    document.getElementById("gameOver").classList.add("hidden");
}

function enterLobby() {

    stopGame();
    hideEverything();

    document.getElementById("lobby").classList.remove("hidden");
}

function openPrivate() {

    hideEverything();

    document.getElementById("privateMenu")
        .classList.remove("hidden");
}

function closePanels() {

    hideEverything();

    document.getElementById("menu")
        .classList.remove("hidden");
}

function createPrivate() {

    let limit = Number(
        document.getElementById("playerLimit").value
    );

    if (limit < 1) limit = 1;
    if (limit > 1000000) limit = 1000000;

    const map =
        document.getElementById("mapSelect").value;

    const solo =
        document.getElementById("soloMode").checked;

    const time =
        Number(document.getElementById("timeSelect").value);

    unlimitedTime = time === 0;

    gameMode = "private";

    hideEverything();

    document.getElementById("lobby").classList.remove("hidden");

    document.getElementById("lobbyStatus").textContent =
        `🔒 Private Server • ${map} • ${limit.toLocaleString()} max players`;

    player.x = 0;
    player.y = 0;
}

function enterPractice() {

    gameMode = "practice";
    timeLeft = 0;
    unlimitedTime = true;

    startGame();
}

function enterDuo() {

    gameMode = "duo";
    timeLeft = 120;
    unlimitedTime = false;

    startGame();
}

function enterGame() {

    gameMode = "arena";
    timeLeft = 120;
    unlimitedTime = false;

    startGame();
}

function startGame() {

    hideEverything();

    canvas.style.display = "block";
    document.getElementById("hud").classList.remove("hidden");

    if (mobile) {
        document
            .getElementById("mobileControls")
            .classList.remove("hidden");
    }

    player.health = 100;
    player.kills = 0;
    player.ammo = weapons[player.weapon].ammo;
    player.reserve = 60;

    spawnEnemies();

    gameRunning = true;

    lastTime = performance.now();

    requestAnimationFrame(loop);
}

function stopGame() {

    gameRunning = false;

    canvas.style.display = "none";

    document.getElementById("hud")
        .classList.add("hidden");

    document.getElementById("mobileControls")
        .classList.add("hidden");
}

function spawnEnemies() {

    enemies = [];

    let amount =
        gameMode === "practice" ? 8 : 5;

    for (let i = 0; i < amount; i++) {

        enemies.push({
            x: Math.random() * W,
            y: Math.random() * H,
            health: 100,
            speed: 1 + Math.random(),
            size: 25
        });
    }
}

function equip(name) {

    player.weapon = name;

    document.getElementById("lobbyStatus").textContent =
        "Equipped: " + name;

    document.getElementById("weapon").textContent =
        "⚔️ " + name;
}

function shoot() {

    if (!gameRunning) return;

    const weapon = weapons[player.weapon];

    if (player.weapon !== "Steel Blade") {

        if (player.ammo <= 0) {
            reload();
            return;
        }

        player.ammo--;
    }

    let target = null;
    let distanceBest = Infinity;

    for (const enemy of enemies) {

        const dx = enemy.x - W / 2;
        const dy = enemy.y - H / 2;

        const distance =
            Math.sqrt(dx * dx + dy * dy);

        if (
            distance < distanceBest &&
            distance < weapon.range
        ) {
            target = enemy;
            distanceBest = distance;
        }
    }

    if (target) {

        target.health -= weapon.damage;

        if (target.health <= 0) {

            player.kills++;

            target.x = Math.random() * W;
            target.y = Math.random() * H;
            target.health = 100;
        }
    }

    updateHUD();
}

function reload() {

    if (player.weapon === "Steel Blade") return;

    const maxAmmo = weapons[player.weapon].ammo;

    if (player.ammo >= maxAmmo) return;

    const amount =
        Math.min(
            maxAmmo - player.ammo,
            player.reserve
        );

    player.ammo += amount;
    player.reserve -= amount;

    updateHUD();
}

function jumpPad() {

    player.y -= 250;

    document.getElementById("lobbyStatus").textContent =
        "⬆️ Jump pad activated!";
}

function togglePrivateInfo() {

    if (gameMode !== "private") return;

    alert(
        "PRIVATE SERVER\n\n" +
        "S = Open/close server controls\n\n" +
        "Mobile players can hold the control button."
    );
}

function update() {

    if (!gameRunning) return;

    if (keys["w"]) player.y -= 3;
    if (keys["s"]) player.y += 3;
    if (keys["a"]) player.x -= 3;
    if (keys["d"]) player.x += 3;

    if (!document.getElementById("outBounds")?.checked) {

        player.x =
            Math.max(-W / 2,
            Math.min(W / 2, player.x));

        player.y =
            Math.max(-H / 2,
            Math.min(H / 2, player.y));
    }

    for (const enemy of enemies) {

        const tx = W / 2 + player.x;
        const ty = H / 2 + player.y;

        const dx = tx - enemy.x;
        const dy = ty - enemy.y;

        const distance =
            Math.sqrt(dx * dx + dy * dy);

        if (distance > 100) {

            enemy.x +=
                dx / distance * enemy.speed;

            enemy.y +=
                dy / distance * enemy.speed;
        }

        if (distance < 65) {
            player.health -= .08;
        }
    }

    if (player.health <= 0) {

        gameRunning = false;

        document.getElementById("result")
            .textContent = "YOU LOST";

        document.getElementById("gameOver")
            .classList.remove("hidden");
    }

    updateHUD();
}

function draw() {

    ctx.fillStyle = "#202832";
    ctx.fillRect(0, 0, W, H);

    // Floor
    ctx.strokeStyle = "#303b47";
    ctx.lineWidth = 2;

    for (let x = 0; x < W; x += 50) {

        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
    }

    for (let y = 0; y < H; y += 50) {

        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
    }

    // Arena obstacles
    ctx.fillStyle = "#4a5664";

    ctx.fillRect(
        W / 2 - 250,
        H / 2 - 45,
        100,
        90
    );

    ctx.fillRect(
        W / 2 + 150,
        H / 2 - 45,
        100,
        90
    );

    // Jump pads
    ctx.fillStyle = "#25d7ff";

    ctx.beginPath();
    ctx.arc(100, 100, 35, 0, Math.PI * 2);
    ctx.fill();

    // Enemies
    for (const enemy of enemies) {

        ctx.fillStyle = "#e33";

        ctx.beginPath();
        ctx.arc(
            enemy.x,
            enemy.y,
            enemy.size,
            0,
            Math.PI * 2
        );
        ctx.fill();

        ctx.fillStyle = "#111";
        ctx.fillRect(
            enemy.x - 25,
            enemy.y - 40,
            50,
            6
        );

        ctx.fillStyle = "#42e66b";

        ctx.fillRect(
            enemy.x - 25,
            enemy.y - 40,
            50 * (enemy.health / 100),
            6
        );
    }

    // Player
    ctx.fillStyle = "#3286ff";

    ctx.beginPath();
    ctx.arc(
        W / 2,
        H / 2,
        20,
        0,
        Math.PI * 2
    );
    ctx.fill();
}

function updateHUD() {

    document.getElementById("health").textContent =
        "❤️ " + Math.max(0, Math.floor(player.health));

    document.getElementById("kills").textContent =
        "KILLS: " + player.kills;

    document.getElementById("weapon").textContent =
        "⚔️ " + player.weapon;

    document.getElementById("ammo").textContent =
        player.weapon === "Steel Blade"
            ? "∞"
            : `${player.ammo} / ${player.reserve}`;

    document.getElementById("modeText").textContent =
        gameMode.toUpperCase();

    if (unlimitedTime) {

        document.getElementById("timer")
            .textContent = "∞";

    } else {

        const minutes =
            Math.floor(timeLeft / 60);

        const seconds =
            timeLeft % 60;

        document.getElementById("timer")
            .textContent =
            String(minutes).padStart(2,"0")
            + ":" +
            String(seconds).padStart(2,"0");
    }
}

let lastTime = 0;

function loop(now) {

    if (!gameRunning) return;

    if (!unlimitedTime && now - lastTime > 1000) {

        timeLeft--;

        lastTime = now;

        if (timeLeft <= 0) {

            gameRunning = false;

            document.getElementById("result")
                .textContent = "TIME'S UP!";

            document.getElementById("gameOver")
                .classList.remove("hidden");

            return;
        }
    }

    update();
    draw();

    requestAnimationFrame(loop);
}

/* PC mouse shooting */

canvas.addEventListener("click", () => {

    if (!mobile) {
        shoot();
    }
});

/* Mobile */

document.getElementById("fire")
.addEventListener("touchstart", e => {
    e.preventDefault();
    shoot();
});

document.getElementById("reload")
.addEventListener("touchstart", e => {
    e.preventDefault();
    reload();
});

document.getElementById("jump")
.addEventListener("touchstart", e => {
    e.preventDefault();
    jumpPad();
});

document.getElementById("switchWeapon")
.addEventListener("touchstart", e => {

    e.preventDefault();

    if (player.weapon === "Blaster")
        equip("Rifle");
    else if (player.weapon === "Rifle")
        equip("Steel Blade");
    else
        equip("Blaster");
});

/* Mobile 2 joystick */

let joystick = false;

const joystickElement =
    document.getElementById("joystick");

const stick =
    document.getElementById("stick");

joystickElement.addEventListener(
    "touchstart",
    () => joystick = true
);

document.addEventListener(
    "touchend",
    () => {

        joystick = false;

        stick.style.left = "38px";
        stick.style.top = "38px";
    }
);

document.addEventListener(
    "touchmove",
    e => {

        if (!joystick || !mobile) return;

        const touch = e.touches[0];

        const rect =
            joystickElement.getBoundingClientRect();

        let x =
            touch.clientX -
            rect.left -
            67;

        let y =
            touch.clientY -
            rect.top -
            67;

        const distance =
            Math.sqrt(x*x + y*y);

        if (distance > 45) {

            x = x / distance * 45;
            y = y / distance * 45;
        }

        stick.style.left =
            (38 + x) + "px";

        stick.style.top =
            (38 + y) + "px";

        player.x += x * .08;
        player.y += y * .08;
    }
);

/* Start with the menu */

document.getElementById("menu")
    .classList.remove("hidden");

/*
To activate Mobile 2 from your own code:
mobile = true;
*/

document.querySelectorAll("#menu button")
.forEach(button => {

    button.addEventListener("click", () => {

        if (button.textContent.includes("Mobile")) {
            mobile = true;
        }
    });
});