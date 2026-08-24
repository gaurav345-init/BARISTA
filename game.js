import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x222222);

const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
);

camera.rotation.order = "YXZ";

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff, 0xaeb4b6, 1.2));
scene.add(new THREE.AmbientLight(0xffffff, 0.3));

const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
keyLight.position.set(-3, 24, 6);
keyLight.castShadow = true;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0xddeaff, 0.8);
fillLight.position.set(-12, 19, -12);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(0xffffff, 0.45);
rimLight.position.set(5, 20, -3);
scene.add(rimLight);

const instructions = document.getElementById("instructions");
const backToIndexBtn = document.getElementById("back-to-index-btn");
const recipeBookOverlay = document.getElementById("recipe-book-overlay");
const recipeBackButton = document.getElementById("recipe-back");
const interactionPrompt = document.getElementById("interaction-prompt");
const musicPlayerOverlay = document.getElementById("music-player-overlay");
const coffeeMachineOverlay = document.getElementById("coffee-machine-overlay");
const coffeeBackButton = document.getElementById("coffee-back");

const pressedKeys = new Set();
const clock = new THREE.Clock();

const playerHeight = 1.75;
const playerRadius = 0.18;
const moveSpeed = 3.2;
const mouseSensitivity = 0.002;
const interactionDistance = 2.4;

// Measured from cafeNew.glb: its walkable floor is y = 0. The exact outline
// is checked against the model's connected café-exterior floor geometry.
const newCafeLayout = {
    floorY: 0,
    // The black entrance door is on the north side; face down the aisle
    // towards the counter when the café opens.
    spawn: new THREE.Vector3(-1.5, 0, -0.58),
    lookAt: new THREE.Vector3(-1.5, 0, -2.2),
};

// The serving area sits on a separately exported floor section behind the
// counter, so it does not appear in the entry floor's y = 0 raycast.
const barWalkableArea = new THREE.Box2(
    new THREE.Vector2(-4.55, -5.15),
    new THREE.Vector2(0.45, -2.3)
);

let cafe = null;

const interactionRaycaster = new THREE.Raycaster();
const walkableFloorRaycaster = new THREE.Raycaster();
const collisionRaycaster = new THREE.Raycaster();
const floorRayOrigin = new THREE.Vector3();
const downward = new THREE.Vector3(0, -1, 0);
const interactionPoint = new THREE.Vector3();
const collisionOrigin = new THREE.Vector3();
const collisionDirection = new THREE.Vector3();
const collisionSide = new THREE.Vector3();
const walkableAreaPoint = new THREE.Vector2();
let book = null;
let vinylPlayer = null;
let coffeeMachine = null;
let bookClickArea = null;
let vinylClickArea = null;
let coffeeMachineClickArea = null;
const collisionMeshes = [];

function enterCafe() {
    renderer.domElement.requestPointerLock();
}

function openRecipeBook() {
    pressedKeys.clear();

    recipeBookOverlay.classList.remove("invisible");
    recipeBookOverlay.setAttribute("aria-hidden", "false");
    interactionPrompt.classList.add("invisible");

    if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock();
    }
}

function closeRecipeBook() {
    recipeBookOverlay.classList.add("invisible");
    recipeBookOverlay.setAttribute("aria-hidden", "true");
    renderer.domElement.requestPointerLock();
}

function openCoffeeMachine() {
    pressedKeys.clear();

    coffeeMachineOverlay.classList.remove("invisible");
    coffeeMachineOverlay.setAttribute("aria-hidden", "false");
    interactionPrompt.classList.add("invisible");

    if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock();
    }
}

function closeCoffeeMachine() {
    coffeeMachineOverlay.classList.add("invisible");
    coffeeMachineOverlay.setAttribute("aria-hidden", "true");
    renderer.domElement.requestPointerLock();
}

function isLookingAtInteractable(clickArea) {
    if (document.pointerLockElement !== renderer.domElement || !clickArea) {
        return false;
    }

    interactionRaycaster.setFromCamera(new THREE.Vector2(), camera);
    const hit = interactionRaycaster.ray.intersectBox(clickArea, interactionPoint);

    return Boolean(hit && camera.position.distanceTo(hit) <= interactionDistance);
}

function isLookingAtBook() {
    return isLookingAtInteractable(bookClickArea);
}

function setMusicPlayerVisible(visible) {
    musicPlayerOverlay.classList.toggle("invisible", !visible);
    musicPlayerOverlay.setAttribute("aria-hidden", String(!visible));

    if (visible) {
        pressedKeys.clear();
        if (document.pointerLockElement === renderer.domElement) {
            document.exitPointerLock();
        }
    } else {
        renderer.domElement.requestPointerLock();
    }
}

function toggleMusicPlayer() {
    if (!recipeBookOverlay.classList.contains("invisible")) return;
    if (!coffeeMachineOverlay.classList.contains("invisible")) return;
    setMusicPlayerVisible(musicPlayerOverlay.classList.contains("invisible"));
}

function isLookingAtVinylPlayer() {
    return isLookingAtInteractable(vinylClickArea);
}

function isLookingAtCoffeeMachine() {
    return isLookingAtInteractable(coffeeMachineClickArea);
}

instructions.addEventListener("click", enterCafe);

backToIndexBtn.addEventListener("click", (event) => {
    // Stop this from bubbling up to the #instructions click handler above,
    // which would otherwise immediately re-request pointer lock instead of
    // navigating away.
    event.stopPropagation();
    window.location.href = "index.html";
});

renderer.domElement.addEventListener("click", () => {
    if (isLookingAtBook()) {
        openRecipeBook();
        return;
    }

    if (isLookingAtVinylPlayer()) {
        toggleMusicPlayer();
        return;
    }

    if (isLookingAtCoffeeMachine()) {
        openCoffeeMachine();
        return;
    }

    if (document.pointerLockElement !== renderer.domElement) {
        enterCafe();
    }
});

recipeBackButton.addEventListener("click", closeRecipeBook);
coffeeBackButton.addEventListener("click", closeCoffeeMachine);

coffeeMachineOverlay.addEventListener("click", (event) => {
    if (event.target === coffeeMachineOverlay) {
        closeCoffeeMachine();
    }
});

musicPlayerOverlay.addEventListener("click", (event) => {
    if (event.target === musicPlayerOverlay) {
        setMusicPlayerVisible(false);
    }
});

document.addEventListener("pointerlockchange", () => {
    const isInside = document.pointerLockElement === renderer.domElement;

    instructions.style.display = isInside ? "none" : "grid";
});

document.addEventListener("mousemove", (event) => {
    if (document.pointerLockElement !== renderer.domElement) return;

    camera.rotation.y -= event.movementX * mouseSensitivity;
    camera.rotation.x -= event.movementY * mouseSensitivity;

    camera.rotation.x = THREE.MathUtils.clamp(
        camera.rotation.x,
        -Math.PI / 2 + 0.05,
        Math.PI / 2 - 0.05
    );
});

function updateKey(event, pressed) {
    const movementKeys = [
        "KeyW",
        "KeyA",
        "KeyS",
        "KeyD",
        "ArrowUp",
        "ArrowLeft",
        "ArrowDown",
        "ArrowRight"
    ];

    if (!movementKeys.includes(event.code)) return;

    event.preventDefault();

    if (pressed) {
        pressedKeys.add(event.code);
    } else {
        pressedKeys.delete(event.code);
    }
}

window.addEventListener("keydown", (event) => updateKey(event, true));
window.addEventListener("keyup", (event) => updateKey(event, false));
window.addEventListener("blur", () => pressedKeys.clear());

window.addEventListener("keydown", (event) => {
    if (event.code !== "Escape") return;

    if (!musicPlayerOverlay.classList.contains("invisible")) {
        event.preventDefault();
        setMusicPlayerVisible(false);
        return;
    }

    if (!coffeeMachineOverlay.classList.contains("invisible")) {
        event.preventDefault();
        closeCoffeeMachine();
    }
});

function isPressed(...keys) {
    return keys.some((key) => pressedKeys.has(key));
}

function hasWalkableFloor(x, z) {
    if (!cafe) return false;

    walkableAreaPoint.set(x, z);
    if (barWalkableArea.containsPoint(walkableAreaPoint)) {
        return true;
    }

    floorRayOrigin.set(x, newCafeLayout.floorY + playerHeight + 1, z);
    walkableFloorRaycaster.set(floorRayOrigin, downward);

    return walkableFloorRaycaster
        .intersectObject(cafe, true)
        .some((hit) => Math.abs(hit.point.y - newCafeLayout.floorY) < 0.16);
}

function canStandAt(x, z) {
    // Use the player's center for the floor check. The sweep collision below
    // supplies the body width, so a narrow real doorway is not rejected just
    // because its edge is beside the player's shoulders.
    return hasWalkableFloor(x, z);
}

function isMovementBlocked(x, z, movement) {
    const distance = movement.length();
    if (distance === 0) return false;

    collisionDirection.copy(movement).normalize();
    collisionSide.set(-collisionDirection.z, 0, collisionDirection.x);

    // Sweep three rays across the player's width at several heights. Thin
    // chair legs can no longer fall between a single center ray.
    return [0.28, 0.7, 1.0, 1.3].some((height) => (
        [-playerRadius, 0, playerRadius].some((sideOffset) => {
            collisionOrigin
                .set(x, newCafeLayout.floorY + height, z)
                .addScaledVector(collisionSide, sideOffset);

            collisionRaycaster.set(collisionOrigin, collisionDirection);
            collisionRaycaster.far = distance + playerRadius;

            return collisionRaycaster
                .intersectObjects(collisionMeshes, false)
                .some((hit) => Boolean(hit.face));
        })
    ));
}

function updatePlayer(delta) {
    if (!cafe || document.pointerLockElement !== renderer.domElement) {
        return;
    }

    const forwardAmount =
        (isPressed("KeyW", "ArrowUp") ? 1 : 0) -
        (isPressed("KeyS", "ArrowDown") ? 1 : 0);

    const sideAmount =
        (isPressed("KeyD", "ArrowRight") ? 1 : 0) -
        (isPressed("KeyA", "ArrowLeft") ? 1 : 0);

    if (forwardAmount === 0 && sideAmount === 0) return;

    const forward = camera.getWorldDirection(new THREE.Vector3());
    forward.y = 0;
    forward.normalize();

    const right = new THREE.Vector3(-forward.z, 0, forward.x);

    const movement = forward
        .multiplyScalar(forwardAmount)
        .addScaledVector(right, sideAmount)
        .normalize()
        .multiplyScalar(moveSpeed * delta);

    const nextX = camera.position.x + movement.x;
    if (
        canStandAt(nextX, camera.position.z) &&
        !isMovementBlocked(camera.position.x, camera.position.z, movement)
    ) {
        camera.position.x = nextX;
    }

    const nextZ = camera.position.z + movement.z;
    if (
        canStandAt(camera.position.x, nextZ) &&
        !isMovementBlocked(camera.position.x, camera.position.z, movement)
    ) {
        camera.position.z = nextZ;
    }

    camera.position.y = newCafeLayout.floorY + playerHeight;
}

const loader = new GLTFLoader();

loader.load(
    "cafeNew.glb",

    (gltf) => {
        cafe = gltf.scene;
        scene.add(cafe);
        cafe.updateMatrixWorld(true);

        // Position the player first, before any optional prop lookups below.
        // If one of those lookups ever fails, movement and spawn must still
        // work — a missing decorative object should never strand the player.
        camera.position.set(
            newCafeLayout.spawn.x,
            newCafeLayout.floorY + playerHeight,
            newCafeLayout.spawn.z
        );

        camera.lookAt(
            newCafeLayout.lookAt.x,
            camera.position.y,
            newCafeLayout.lookAt.z
        );

        book = cafe.getObjectByName("Architexture_0");
        vinylPlayer = cafe.getObjectByName("pCube17_vinil_0");

        // These boxes are intentionally small but slightly forgiving around
        // the visible book and record, so clicks work without broad look cones.
        if (book) {
            bookClickArea = new THREE.Box3().setFromObject(book).expandByScalar(0.18);
        } else {
            console.warn('"Architexture_0" (book) not found in cafeNew.glb; book interaction disabled.');
        }

        if (vinylPlayer) {
            vinylClickArea = new THREE.Box3()
                .setFromObject(vinylPlayer)
                .expandByScalar(0.22);
        } else {
            console.warn('"pCube17_vinil_0" (vinyl player) not found in cafeNew.glb; music player interaction disabled.');
        }

        // The espresso machine's exact node name isn't reliable across
        // exports, so find it by its material fingerprint instead of a
        // hardcoded name — carbon_fiber/bottom_and_selectors only appear on
        // this prop in cafeNew.glb.
        const coffeeMachineMaterialNames = new Set([
            "carbon_fiber",
            "bottom_and_selectors",
        ]);
        let coffeeMachinePart = null;

        cafe.traverse((object) => {
            if (coffeeMachinePart || !object.isMesh) return;

            const materials = Array.isArray(object.material)
                ? object.material
                : [object.material];

            const matches = materials.some(
                (material) => material?.name && coffeeMachineMaterialNames.has(material.name)
            );

            if (matches) coffeeMachinePart = object;
        });

        if (coffeeMachinePart) {
            coffeeMachine = coffeeMachinePart.parent || coffeeMachinePart;
            coffeeMachineClickArea = new THREE.Box3()
                .setFromObject(coffeeMachine)
                .expandByScalar(0.2);
        } else {
            console.warn("Espresso machine mesh not found in cafeNew.glb; coffee machine interaction disabled.");
        }

        cafe.traverse((object) => {
            if (!object.isMesh) return;

            const materials = Array.isArray(object.material)
                ? object.material
                : [object.material];

            const isExteriorOrCounter = materials.some((material) =>
                material?.name.toLowerCase().includes("building_baked")
            );

            for (const material of materials) {
                if (!material) continue;

                material.envMapIntensity = 1.25;
                // The café is a connected, baked mesh. Double-sided raycasts
                // make its furniture and walls collide from either direction.
                material.side = THREE.DoubleSide;
                material.needsUpdate = true;

            }

            object.castShadow = true;
            object.receiveShadow = true;

            // cafeNew exports the counter as part of Building_Baked with the
            // exterior. Keep it out of object collision so the bar entrance
            // remains passable; the floor check still prevents leaving.
            if (!isExteriorOrCounter) {
                collisionMeshes.push(object);
            }

        });

    },

    undefined,

    (error) => {
        console.error("CAFE FAILED TO LOAD:", error);
    }
);

function animate() {
    updatePlayer(Math.min(clock.getDelta(), 0.1));

    const lookingAtBook = isLookingAtBook();
    const lookingAtVinyl = !lookingAtBook && isLookingAtVinylPlayer();
    const lookingAtCoffeeMachine =
        !lookingAtBook && !lookingAtVinyl && isLookingAtCoffeeMachine();

    interactionPrompt.classList.toggle(
        "invisible",
        !lookingAtBook && !lookingAtVinyl && !lookingAtCoffeeMachine
    );
    interactionPrompt.textContent = lookingAtBook
        ? "CLICK THE BOOK TO READ"
        : lookingAtVinyl
        ? "CLICK THE VINYL PLAYER FOR MUSIC"
        : "CLICK THE ESPRESSO MACHINE TO MAKE COFFEE";

    renderer.render(scene, camera);
}

renderer.setAnimationLoop(animate);

window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});