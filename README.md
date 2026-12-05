# Interstellar Robotics: Starbound

A browser game built with HTML, CSS, and canvas. No install or build step is required.

When the game opens, choose **Play** to read the quick-start guide, then choose **Let’s Go** or **Skip & Play**. Choose **Customise Rocket** to select a paint style first. Rocket paint presets are Interstellar Gold, Arctic Comet, Nova Red, and Nebula Violet.

## Play

Open `index.html` in a modern browser. On a computer, use **WASD** or the **arrow keys** to fly, **Shift** to boost, and **Space** to fire. Fly close to a planet or asteroid and press **Y** to land. On foot, use **WASD** to explore, press **C** for first-person (W/S walk, A/D turn), **Space** to fight, **Y** to collect an artifact, **Q** to talk, and **F** to return to your ship. On touch screens, use the on-screen controls.

Explore ten star systems with 80 planets, alien encounters, and asteroid belts. Each system has a bright star at its center. Fly near it and press **Y** to start a star mini-game. Challenges rotate between **Star Core Resonance** (time three signal locks), **Alien Memory Echo** (repeat a four-symbol pattern), and **Asteroid Drift** (dodge meteors across three lanes). Use the displayed buttons or keys. Each star pays once, but its mini-game can be replayed. Fly beyond a system's outer frontier to warp onward. Explore different landscapes, find artifacts, and challenge planetary guardians on three special worlds in each system, each with a different attack such as magma fans, frost shards, prism beams, tidal waves, seeker spores, gravity pulses, rift mines, or ion sweeps.

Evil raider ships attack at random. Shoot a raider until it is disabled, then fly close and press **Y** to dock. Explore the ship on foot, defeat its hostile alien crew with **Space**, and walk to the armory terminal at the far end. Press **Y** there to spend salvage on stronger weapons. Each boarding earns salvage, and defeated aliens drop more. Press **F** to return to your ship.

The armory sells the **Ion Repeater**, **Nova Cannon**, and **Singularity Lance**. Weapons strengthen your shots both in space and while boarding. Artifacts grant one of four upgrades: **Basic**, **Rare**, **Legendary**, or **Godly**.

On touch screens, use the on-screen direction pad and action buttons. The layout adapts to phones, tablets, and computers. If your ship or suit is destroyed, choose **TRY AGAIN**.

## Cinematic moments

Major exploration actions now play a short, skippable cinematic scene: landing, collecting artifacts, meeting aliens, boarding or leaving a raider, starting a star challenge, buying weapons, selecting destinations, defeating a guardian, and repairing after defeat. Skip with **Enter**, **Escape**, or the on-screen button. Blaster shots stay immediate for responsive combat.

Press **C** (or tap the camera button) to cycle **Follow**, **Wide**, **Close**, and **Cockpit** in flight. On foot, C toggles between explorer view and **first-person**. In first-person, **W/S** walk forward/back and **A/D** turn. Cockpit view hides the ship, turns the view with your heading, and adds a first-person windshield, targeting reticle, and flight dashboard.

Planet surfaces scroll as you walk: nearby rocks and terrain move with you, while distant ridges shift more slowly for depth.

Cockpit flight uses a perspective view: with W/S thrust, planets and asteroids grow larger as you approach and recede as you reverse, while the starfield streams with your speed.

## Install as an app

Starbound is a Progressive Web App and can be installed on supported phones, tablets, and computers. Open the game over HTTPS and choose **Install Starbound App** from the start screen. If the browser does not show an install prompt, open the link in Chrome or Safari and use the browser install option. On iPhone/iPad, use Safari **Share → Add to Home Screen**. Once loaded, the game files are cached for offline launch. The browser version remains available at https://astrodude-isr.github.io/starbound/.


## Pilot accounts and cloud progress

The start screen includes a player account panel. Players choose a unique username when they register and can change it later. After signing in, explored planets, collected upgrades, star challenges, boss victories, weapons, ship paint, salvage, and system upgrades sync automatically to their account.

Cloud accounts use the deployed Supabase Edge Function and encrypted database configured in `player-save-api/supabase`. The project uses Supabase's Free plan, which has usage limits and can pause after a week of very low activity. It does not collect email addresses and does not currently support password recovery. Encryption keys are derived inside the server function from Supabase's private service-role credential; keep that credential stable or migrate saved data before rotating it.
