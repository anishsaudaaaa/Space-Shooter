// Game variables
let canvas, ctx;
let player;
let enemies = [];
let bullets = [];
let enemyBullets = [];
let powerUps = [];
let particles = [];
let score = 0;
let lives = 3;
let level = 1;
let gameRunning = false;
let keys = {};
let playerPowerUp = null;
let powerUpTimer = 0;
let boss = null;
let bossSpawned = false;
let highScores =
  JSON.parse(localStorage.getItem("spaceShooterHighScores")) || [];

// Initialize game
window.onload = function () {
  canvas = document.getElementById("game-canvas");
  ctx = canvas.getContext("2d");
  canvas.width = 800;
  canvas.height = 600;

  // Set up event listeners
  document.getElementById("start-button").addEventListener("click", startGame);
  document
    .getElementById("restart-button")
    .addEventListener("click", startGame);

  document.addEventListener("keydown", function (e) {
    keys[e.key] = true;

    // Spacebar to shoot
    if (e.key === " " && gameRunning) {
      shoot();
      e.preventDefault();
    }
  });

  document.addEventListener("keyup", function (e) {
    keys[e.key] = false;
  });

  // Load high scores
  displayHighScores();

  // Draw initial screen
  drawStartScreen();
};

// Start the game
function startGame() {
  // Reset game state
  player = {
    x: canvas.width / 2 - 25,
    y: canvas.height - 80,
    width: 50,
    height: 70,
    speed: 5,
    color: "#00aaff",
  };

  enemies = [];
  bullets = [];
  enemyBullets = [];
  powerUps = [];
  particles = [];
  score = 0;
  lives = 3;
  level = 1;
  gameRunning = true;
  playerPowerUp = null;
  powerUpTimer = 0;
  boss = null;
  bossSpawned = false;

  // Update UI
  updateUI();

  // Hide screens
  document.getElementById("start-screen").classList.add("hidden");
  document.getElementById("game-over-screen").classList.add("hidden");

  // Start game loop
  requestAnimationFrame(gameLoop);

  // Start enemy spawning
  spawnEnemies();
}

// Game loop
function gameLoop() {
  if (!gameRunning) return;

  // Clear canvas
  ctx.fillStyle = "black";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Draw starfield background
  drawStarfield();

  // Update and draw player
  updatePlayer();
  drawPlayer();

  // Update and draw enemies
  updateEnemies();
  drawEnemies();

  // Update and draw bullets
  updateBullets();
  drawBullets();

  // Update and draw enemy bullets
  updateEnemyBullets();
  drawEnemyBullets();

  // Update and draw power-ups
  updatePowerUps();
  drawPowerUps();

  // Update and draw particles
  updateParticles();
  drawParticles();

  // Update and draw boss
  if (boss) {
    updateBoss();
    drawBoss();
  }

  // Check for level completion
  if (enemies.length === 0 && !bossSpawned) {
    levelComplete();
  }

  // Update power-up timer
  if (playerPowerUp && powerUpTimer > 0) {
    powerUpTimer--;
    if (powerUpTimer === 0) {
      playerPowerUp = null;
      updatePowerUpIndicator();
    }
  }

  // Continue game loop
  requestAnimationFrame(gameLoop);
}

// Draw starfield background
function drawStarfield() {
  ctx.fillStyle = "white";
  for (let i = 0; i < 100; i++) {
    const x = Math.random() * canvas.width;
    const y = (Math.random() * canvas.height + Date.now() / 50) % canvas.height;
    const size = Math.random() * 2;
    ctx.fillRect(x, y, size, size);
  }
}

// Update player position based on key input
function updatePlayer() {
  if (keys["ArrowLeft"] && player.x > 0) {
    player.x -= player.speed;
  }
  if (keys["ArrowRight"] && player.x < canvas.width - player.width) {
    player.x += player.speed;
  }
  if (keys["ArrowUp"] && player.y > 0) {
    player.y -= player.speed;
  }
  if (keys["ArrowDown"] && player.y < canvas.height - player.height) {
    player.y += player.speed;
  }
}

// Draw player ship
function drawPlayer() {
  ctx.fillStyle = player.color;

  // Ship body
  ctx.beginPath();
  ctx.moveTo(player.x + player.width / 2, player.y);
  ctx.lineTo(player.x + player.width, player.y + player.height);
  ctx.lineTo(player.x, player.y + player.height);
  ctx.closePath();
  ctx.fill();

  // Ship details
  ctx.fillStyle = "#0088cc";
  ctx.fillRect(
    player.x + player.width / 2 - 5,
    player.y + player.height - 20,
    10,
    20
  );

  // Engine glow
  ctx.fillStyle = playerPowerUp === "rapid-fire" ? "#ff3300" : "#00ffaa";
  ctx.beginPath();
  ctx.ellipse(
    player.x + player.width / 2,
    player.y + player.height + 5,
    10,
    15,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();
}

// Shoot bullet
function shoot() {
  const bulletCount = playerPowerUp === "spread" ? 3 : 1;
  const bulletSpeed = playerPowerUp === "rapid-fire" ? 10 : 7;

  for (let i = 0; i < bulletCount; i++) {
    let offsetX = 0;
    if (bulletCount > 1) {
      offsetX = (i - 1) * 15;
    }

    bullets.push({
      x: player.x + player.width / 2 - 2.5 + offsetX,
      y: player.y,
      width: 5,
      height: 15,
      speed: bulletSpeed,
      color: playerPowerUp === "rapid-fire" ? "#ff3300" : "#00aaff",
    });
  }
}

// Spawn enemies
function spawnEnemies() {
  if (!gameRunning) return;

  const enemyTypes = ["basic", "fast", "tank"];
  const enemyCount = 5 + level * 2;

  for (let i = 0; i < enemyCount; i++) {
    const type = enemyTypes[Math.floor(Math.random() * enemyTypes.length)];
    let enemy;

    const x = Math.random() * (canvas.width - 40);
    const y = -40 - Math.random() * 100;

    switch (type) {
      case "basic":
        enemy = {
          x: x,
          y: y,
          width: 40,
          height: 40,
          speed: 2,
          health: 1,
          color: "#ff5555",
          points: 10,
          shootCooldown: 0,
          shootInterval: 120,
        };
        break;
      case "fast":
        enemy = {
          x: x,
          y: y,
          width: 30,
          height: 30,
          speed: 4,
          health: 1,
          color: "#ffff55",
          points: 20,
          shootCooldown: 0,
          shootInterval: 90,
        };
        break;
      case "tank":
        enemy = {
          x: x,
          y: y,
          width: 60,
          height: 60,
          speed: 1,
          health: 3,
          color: "#ffaa00",
          points: 30,
          shootCooldown: 0,
          shootInterval: 150,
        };
        break;
    }

    enemies.push(enemy);
  }

  // Schedule next enemy spawn
  setTimeout(spawnEnemies, 3000 - Math.min(level * 200, 2000));
}

// Update enemies
function updateEnemies() {
  for (let i = enemies.length - 1; i >= 0; i--) {
    const enemy = enemies[i];

    // Move enemy
    enemy.y += enemy.speed;

    // Enemy AI - simple movement patterns
    if (enemy.color === "#ffff55") {
      // Fast enemy
      enemy.x += Math.sin(Date.now() / 500 + i) * 2;
    } else if (enemy.color === "#ffaa00") {
      // Tank enemy
      if (enemy.y > 100) {
        enemy.x += Math.cos(Date.now() / 800 + i) * 1.5;
      }
    }

    // Enemy shooting
    enemy.shootCooldown--;
    if (enemy.shootCooldown <= 0 && enemy.y > 0) {
      enemyShoot(enemy);
      enemy.shootCooldown = enemy.shootInterval;
    }

    // Remove if off screen
    if (enemy.y > canvas.height) {
      enemies.splice(i, 1);
      continue;
    }

    // Check collision with player
    if (checkCollision(player, enemy)) {
      takeDamage();
      createExplosion(
        enemy.x + enemy.width / 2,
        enemy.y + enemy.height / 2,
        enemy.color
      );
      enemies.splice(i, 1);
      continue;
    }

    // Check collision with bullets
    for (let j = bullets.length - 1; j >= 0; j--) {
      if (checkCollision(bullets[j], enemy)) {
        enemy.health--;
        createParticles(
          enemy.x + enemy.width / 2,
          enemy.y + enemy.height / 2,
          enemy.color
        );
        bullets.splice(j, 1);

        if (enemy.health <= 0) {
          score += enemy.points;
          createExplosion(
            enemy.x + enemy.width / 2,
            enemy.y + enemy.height / 2,
            enemy.color
          );

          // Chance to drop power-up
          if (Math.random() < 0.2) {
            spawnPowerUp(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
          }

          enemies.splice(i, 1);
          updateUI();
        }
        break;
      }
    }
  }
}

// Draw enemies
function drawEnemies() {
  enemies.forEach((enemy) => {
    ctx.fillStyle = enemy.color;

    // Enemy body
    ctx.beginPath();
    ctx.moveTo(enemy.x, enemy.y + enemy.height);
    ctx.lineTo(enemy.x + enemy.width / 2, enemy.y);
    ctx.lineTo(enemy.x + enemy.width, enemy.y + enemy.height);
    ctx.closePath();
    ctx.fill();

    // Enemy details
    ctx.fillStyle = "#cc0000";
    ctx.fillRect(
      enemy.x + enemy.width / 2 - 5,
      enemy.y + enemy.height / 2 - 5,
      10,
      10
    );

    // Health bar for tank enemies
    if (enemy.health > 1) {
      ctx.fillStyle = "red";
      ctx.fillRect(enemy.x, enemy.y - 10, enemy.width, 5);

      ctx.fillStyle = "green";
      ctx.fillRect(enemy.x, enemy.y - 10, enemy.width * (enemy.health / 3), 5);
    }
  });
}

// Enemy shooting
function enemyShoot(enemy) {
  enemyBullets.push({
    x: enemy.x + enemy.width / 2 - 2.5,
    y: enemy.y + enemy.height,
    width: 5,
    height: 10,
    speed: 5,
    color: enemy.color,
  });
}

// Update bullets
function updateBullets() {
  for (let i = bullets.length - 1; i >= 0; i--) {
    bullets[i].y -= bullets[i].speed;

    // Remove if off screen
    if (bullets[i].y < 0) {
      bullets.splice(i, 1);
    }
  }
}

// Draw bullets
function drawBullets() {
  bullets.forEach((bullet) => {
    ctx.fillStyle = bullet.color;
    ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);

    // Add glow effect
    ctx.fillStyle = "white";
    ctx.fillRect(
      bullet.x + 1,
      bullet.y + 1,
      bullet.width - 2,
      bullet.height - 2
    );
  });
}

// Update enemy bullets
function updateEnemyBullets() {
  for (let i = enemyBullets.length - 1; i >= 0; i--) {
    enemyBullets[i].y += enemyBullets[i].speed;

    // Remove if off screen
    if (enemyBullets[i].y > canvas.height) {
      enemyBullets.splice(i, 1);
      continue;
    }

    // Check collision with player
    if (checkCollision(enemyBullets[i], player)) {
      takeDamage();
      enemyBullets.splice(i, 1);
    }
  }
}

// Draw enemy bullets
function drawEnemyBullets() {
  enemyBullets.forEach((bullet) => {
    ctx.fillStyle = bullet.color;
    ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
  });
}

// Spawn power-up
function spawnPowerUp(x, y) {
  const powerUpTypes = ["shield", "rapid-fire", "spread"];
  const type = powerUpTypes[Math.floor(Math.random() * powerUpTypes.length)];

  let color;
  switch (type) {
    case "shield":
      color = "#00ffaa";
      break;
    case "rapid-fire":
      color = "#ff3300";
      break;
    case "spread":
      color = "#aa00ff";
      break;
  }

  powerUps.push({
    x: x - 15,
    y: y,
    width: 30,
    height: 30,
    speed: 2,
    type: type,
    color: color,
  });
}

// Update power-ups
function updatePowerUps() {
  for (let i = powerUps.length - 1; i >= 0; i--) {
    const powerUp = powerUps[i];

    // Move power-up
    powerUp.y += powerUp.speed;

    // Remove if off screen
    if (powerUp.y > canvas.height) {
      powerUps.splice(i, 1);
      continue;
    }

    // Check collision with player
    if (checkCollision(player, powerUp)) {
      activatePowerUp(powerUp.type);
      powerUps.splice(i, 1);
    }
  }
}

// Draw power-ups
function drawPowerUps() {
  powerUps.forEach((powerUp) => {
    ctx.fillStyle = powerUp.color;

    // Power-up shape
    ctx.beginPath();
    ctx.arc(
      powerUp.x + powerUp.width / 2,
      powerUp.y + powerUp.height / 2,
      powerUp.width / 2,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Power-up symbol
    ctx.fillStyle = "white";
    ctx.font = "16px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    let symbol = "";
    switch (powerUp.type) {
      case "shield":
        symbol = "S";
        break;
      case "rapid-fire":
        symbol = "R";
        break;
      case "spread":
        symbol = "M";
        break;
    }

    ctx.fillText(
      symbol,
      powerUp.x + powerUp.width / 2,
      powerUp.y + powerUp.height / 2
    );
  });
}

// Activate power-up
function activatePowerUp(type) {
  playerPowerUp = type;
  powerUpTimer = 600; // 10 seconds at 60 FPS

  // Visual feedback
  createParticles(
    player.x + player.width / 2,
    player.y + player.height / 2,
    type === "shield"
      ? "#00ffaa"
      : type === "rapid-fire"
      ? "#ff3300"
      : "#aa00ff"
  );

  updatePowerUpIndicator();
}

// Update power-up indicator
function updatePowerUpIndicator() {
  const indicator = document.getElementById("power-up-indicator");

  if (playerPowerUp) {
    let text = "";
    let color = "";

    switch (playerPowerUp) {
      case "shield":
        text = "Shield";
        color = "#00ffaa";
        break;
      case "rapid-fire":
        text = "Rapid Fire";
        color = "#ff3300";
        break;
      case "spread":
        text = "Spread Shot";
        color = "#aa00ff";
        break;
    }

    indicator.textContent = `Power: ${text} (${Math.ceil(powerUpTimer / 60)}s)`;
    indicator.style.color = color;
  } else {
    indicator.textContent = "Power: None";
    indicator.style.color = "#00aaff";
  }
}

// Create particles for effects
function createParticles(x, y, color) {
  for (let i = 0; i < 5; i++) {
    particles.push({
      x: x,
      y: y,
      size: Math.random() * 3 + 1,
      speedX: Math.random() * 4 - 2,
      speedY: Math.random() * 4 - 2,
      color: color,
      life: 30,
    });
  }
}

// Create explosion
function createExplosion(x, y, color) {
  for (let i = 0; i < 15; i++) {
    particles.push({
      x: x,
      y: y,
      size: Math.random() * 5 + 2,
      speedX: Math.random() * 6 - 3,
      speedY: Math.random() * 6 - 3,
      color: color,
      life: 40,
    });
  }
}

// Update particles
function updateParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];

    p.x += p.speedX;
    p.y += p.speedY;
    p.life--;

    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }
}

// Draw particles
function drawParticles() {
  particles.forEach((p) => {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = p.life / 40;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  });
}

// Level complete
function levelComplete() {
  score += level * 100;
  level++;

  // Spawn boss every 3 levels
  if (level % 3 === 0) {
    spawnBoss();
  } else {
    spawnEnemies();
  }

  updateUI();
}

// Spawn boss
function spawnBoss() {
  bossSpawned = true;

  // Show boss warning
  const warning = document.createElement("div");
  warning.className = "boss-warning";
  warning.textContent = "BOSS INCOMING!";
  document.getElementById("game-container").appendChild(warning);

  setTimeout(() => {
    document.getElementById("game-container").removeChild(warning);

    boss = {
      x: canvas.width / 2 - 75,
      y: -150,
      width: 150,
      height: 150,
      speed: 1,
      health: 20 + level * 5,
      maxHealth: 20 + level * 5,
      color: "#ff0066",
      phase: 1,
      attackCooldown: 0,
      moveDirection: 1,
    };
  }, 2000);
}

// Update boss
function updateBoss() {
  // Move boss into position
  if (boss.y < 50) {
    boss.y += boss.speed;
    return;
  }

  // Boss movement pattern
  boss.x += boss.speed * boss.moveDirection;

  // Change direction at edges
  if (boss.x <= 0 || boss.x >= canvas.width - boss.width) {
    boss.moveDirection *= -1;
  }

  // Boss attacks
  boss.attackCooldown--;
  if (boss.attackCooldown <= 0) {
    bossAttack();
    boss.attackCooldown = 60 - Math.min(level * 5, 40);
  }

  // Check collision with bullets
  for (let i = bullets.length - 1; i >= 0; i--) {
    if (checkCollision(bullets[i], boss)) {
      boss.health--;
      createParticles(bullets[i].x, bullets[i].y, boss.color);
      bullets.splice(i, 1);

      if (boss.health <= 0) {
        score += 500 + level * 100;
        createExplosion(
          boss.x + boss.width / 2,
          boss.y + boss.height / 2,
          boss.color
        );
        boss = null;
        bossSpawned = false;
        updateUI();

        // Spawn power-ups
        for (let i = 0; i < 3; i++) {
          setTimeout(() => {
            spawnPowerUp(
              Math.random() * (canvas.width - 30),
              Math.random() * (canvas.height / 2)
            );
          }, i * 500);
        }

        return;
      }

      // Boss phase change
      if (boss.health <= boss.maxHealth / 2 && boss.phase === 1) {
        boss.phase = 2;
        boss.speed *= 1.5;
        boss.attackCooldown = 30;
      }

      updateUI();
    }
  }

  // Check collision with player
  if (checkCollision(player, boss)) {
    takeDamage();
  }
}

// Boss attack
function bossAttack() {
  if (boss.phase === 1) {
    // Single targeted shot
    const angle = Math.atan2(
      player.y + player.height / 2 - (boss.y + boss.height),
      player.x + player.width / 2 - (boss.x + boss.width / 2)
    );

    enemyBullets.push({
      x: boss.x + boss.width / 2 - 5,
      y: boss.y + boss.height,
      width: 10,
      height: 10,
      speedX: Math.cos(angle) * 4,
      speedY: Math.sin(angle) * 4,
      color: "#ff0066",
    });
  } else {
    // Spread shot in phase 2
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      enemyBullets.push({
        x: boss.x + boss.width / 2 - 5,
        y: boss.y + boss.height,
        width: 10,
        height: 10,
        speedX: Math.cos(angle) * 3,
        speedY: Math.sin(angle) * 3,
        color: "#ff0066",
      });
    }
  }
}

// Draw boss
function drawBoss() {
  ctx.fillStyle = boss.color;

  // Boss body
  ctx.beginPath();
  ctx.arc(
    boss.x + boss.width / 2,
    boss.y + boss.height / 2,
    boss.width / 2,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // Boss details
  ctx.fillStyle = "#cc0055";
  ctx.beginPath();
  ctx.arc(
    boss.x + boss.width / 2,
    boss.y + boss.height / 2,
    boss.width / 3,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // Boss health bar
  ctx.fillStyle = "red";
  ctx.fillRect(boss.x, boss.y - 20, boss.width, 10);

  ctx.fillStyle = "green";
  ctx.fillRect(
    boss.x,
    boss.y - 20,
    boss.width * (boss.health / boss.maxHealth),
    10
  );
}

// Take damage
function takeDamage() {
  if (playerPowerUp === "shield") {
    playerPowerUp = null;
    powerUpTimer = 0;
    updatePowerUpIndicator();
    createParticles(
      player.x + player.width / 2,
      player.y + player.height / 2,
      "#00ffaa"
    );
    return;
  }

  lives--;
  updateUI();

  if (lives <= 0) {
    gameOver();
  } else {
    // Player respawn invincibility
    player.color = "#ff3300";
    setTimeout(() => {
      if (gameRunning) player.color = "#00aaff";
    }, 1000);
  }
}

// Game over
function gameOver() {
  gameRunning = false;

  // Add to high scores
  addHighScore(score);

  // Show game over screen
  document.getElementById("final-score").textContent = score;
  document.getElementById("game-over-screen").classList.remove("hidden");
}

// Update UI
function updateUI() {
  document.getElementById("score").textContent = `Score: ${score}`;
  document.getElementById("lives").textContent = `Lives: ${lives}`;
  document.getElementById("level").textContent = `Level: ${level}`;
  updatePowerUpIndicator();
}

// Check collision between two objects
function checkCollision(obj1, obj2) {
  return (
    obj1.x < obj2.x + obj2.width &&
    obj1.x + obj1.width > obj2.x &&
    obj1.y < obj2.y + obj2.height &&
    obj1.y + obj1.height > obj2.y
  );
}

// Add high score
function addHighScore(newScore) {
  highScores.push(newScore);
  highScores.sort((a, b) => b - a);
  highScores = highScores.slice(0, 5); // Keep top 5

  // Save to localStorage
  localStorage.setItem("spaceShooterHighScores", JSON.stringify(highScores));

  // Update display
  displayHighScores();
}

// Display high scores
function displayHighScores() {
  const list = document.getElementById("high-scores-list");
  list.innerHTML = "";

  highScores.forEach((score, index) => {
    const li = document.createElement("li");
    li.textContent = `${index + 1}. ${score}`;
    list.appendChild(li);
  });
}

// Draw start screen
function drawStartScreen() {
  ctx.fillStyle = "black";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#00aaff";
  ctx.font = "48px Arial";
  ctx.textAlign = "center";
  ctx.fillText("SPACE SHOOTER", canvas.width / 2, canvas.height / 3);

  ctx.fillStyle = "white";
  ctx.font = "20px Arial";
  ctx.fillText(
    "Use arrow keys to move and spacebar to shoot",
    canvas.width / 2,
    canvas.height / 2
  );

  ctx.fillStyle = "#00ffaa";
  ctx.font = "24px Arial";
  ctx.fillText(
    "Defeat enemies, collect power-ups, and beat bosses!",
    canvas.width / 2,
    canvas.height / 2 + 40
  );
}
