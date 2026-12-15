"use strict";

var SCALE = 45;
var PREVIEW_SCALE = 12;
var canvas = document.getElementById("design-canvas");
var house = {id:null,name:"My House",rooms:[]};
var activeRoomId = null;
var objects = [];
var selectedId = null;
var objectNumber = 0;
var showGrid = true;
var snapGrid = true;
var canvasZoom = 1;
var undoStack = [];
var redoStack = [];
var dragObject = null;
var dragOffsetX = 0;
var dragOffsetY = 0;
var dragStartX = 0;
var dragStartY = 0;
var dragHistorySaved = false;
var activePointerId = null;
var savedDesigns = [];
var currentWallColour = "#526b7a";
var currentFloorColour = "#e8e5dc";
var autoSaveTimer = null;
var customDialogCallback = null;

var toolDetails = {
    wall:{name:"Wall",width:160,height:14,colour:"#52616a",type:"wall"},
    room:{name:"Room Area",width:220,height:160,colour:"#ffffff",type:"room"},
    door:{name:"Door",width:65,height:14,colour:"#c6a77d",type:"door"},
    window:{name:"Window",width:85,height:14,colour:"#b9d7e2",type:"window"},
    stairs:{name:"Stairs",width:75,height:110,colour:"#d7d0c3",type:"stairs"},
    sofa:{name:"Sofa",width:140,height:75,colour:"#aebdc2",type:"sofa"},
    armchair:{name:"Armchair",width:65,height:65,colour:"#aebdc2",type:"armchair"},
    tv:{name:"TV Unit",width:120,height:35,colour:"#667780",type:"tv"},
    table:{name:"Coffee Table",width:85,height:60,colour:"#c4ad8e",type:"table"},
    bed:{name:"Bed",width:110,height:145,colour:"#cbd8dc",type:"bed"},
    wardrobe:{name:"Wardrobe",width:100,height:45,colour:"#c8b69f",type:"wardrobe"},
    bedside:{name:"Bedside Table",width:45,height:45,colour:"#c9b69d",type:"bedside"},
    cabinet:{name:"Cabinet",width:100,height:45,colour:"#c8b69f",type:"cabinet"},
    fridge:{name:"Fridge",width:55,height:65,colour:"#d9e0e2",type:"fridge"},
    sink:{name:"Sink",width:65,height:55,colour:"#d9e2e4",type:"sink"},
    dining:{name:"Dining Table",width:120,height:75,colour:"#c4ad8e",type:"dining"},
    chair:{name:"Chair",width:45,height:45,colour:"#c9b69d",type:"chair"},
    lamp:{name:"Lamp",width:42,height:42,colour:"#e7d9aa",type:"lamp"},
    plant:{name:"Plant",width:48,height:48,colour:"#b5cbb4",type:"plant"},
    rug:{name:"Rug",width:130,height:90,colour:"#d8d0c2",type:"rug"}
};

function readStorage(key,fallback) {
    try { return JSON.parse(localStorage.getItem(key)) || fallback; }
    catch(error) { return fallback; }
}

savedDesigns = readStorage("homeDesigns",[]);
if(!Array.isArray(savedDesigns)) savedDesigns = [];

function showMessage(message) {
    var toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(window.toastTimer);
    window.toastTimer = setTimeout(function(){toast.classList.remove("show");},2200);
}

function persistDesigns() {
    try {
        localStorage.setItem("homeDesigns",JSON.stringify(savedDesigns));
        return true;
    } catch(error) {
        showMessage("Storage is full. Try removing older projects.");
        return false;
    }
}

function hideAllSections() {
    document.querySelectorAll(".page-section").forEach(function(section){section.classList.add("hidden");});
}

function setHeading(value) {
    document.getElementById("page-heading").textContent = value;
}

function updateNavigation(index) {
    document.querySelectorAll(".nav-button").forEach(function(button,i){
        button.classList.toggle("active",i === index);
    });
}

function showDashboard() {
    hideAllSections();
    document.getElementById("dashboard").classList.remove("hidden");
    setHeading("Dashboard");
    updateNavigation(0);
    updateDashboard();
}

function showHousePlanner() {
    if(!house.rooms.length) {
        showMessage("Create a house and add your first room.");
        createNewHouse();
        return;
    }
    hideAllSections();
    document.getElementById("house-planner").classList.remove("hidden");
    document.getElementById("house-title").textContent = house.name;
    setHeading("House Planner");
    updateNavigation(1);
    renderHousePlan();
}

function showProjects() {
    hideAllSections();
    document.getElementById("projects").classList.remove("hidden");
    setHeading("My Projects");
    updateNavigation(2);
    updateProjects();
}

function createNewHouse() {
    openNameModal(
        "Create Your House",
        "Choose a name for your new house project.",
        "My Dream House",
        function(name) {

            // Save the existing project before creating another
            if(house && house.id && house.rooms && house.rooms.length) {
                var previousDesigns = savedDesigns.slice();
                var oldHouse = JSON.parse(JSON.stringify(house));

                oldHouse.updatedAt = Date.now();
                oldHouse.thumbnail = createHouseThumbnail(oldHouse);

                var index = savedDesigns.findIndex(function(item) {
                    return item.id === oldHouse.id;
                });

                if(index !== -1) {
                    savedDesigns[index] = oldHouse;
                } else {
                    savedDesigns.push(oldHouse);
                }

                if(!persistDesigns()) {
                    savedDesigns = previousDesigns;
                    return;
                }
            }

            // Generate a unique project ID
            var newId = Date.now();

            while(savedDesigns.some(function(item) {
                return item.id === newId;
            })) {
                newId++;
            }

            // Create the new project
            house = {
                id:newId,
                name:name.slice(0,80),
                rooms:[]
            };

            addRoomData("Living Room",20,15,0,0);

            updateDashboard();
            openRoom(house.rooms[0].id);
            renderSidebarProjects();

            showMessage("Your new house has been created.");
        }
    );
}

function renameHouse() {
    openNameModal(
        "Rename Your House",
        "Enter a new name for your house project.",
        house.name,
        function(name) {
            house.name = name.slice(0,80);
            house.updatedAt = Date.now();

            document.getElementById("house-title").textContent = house.name;

            var index = savedDesigns.findIndex(function(item) {
                return item.id === house.id;
            });

            if(index !== -1) {
                savedDesigns[index] = JSON.parse(JSON.stringify(house));
                persistDesigns();
                updateDashboard();
            }

            renderSidebarProjects();
            scheduleAutoSave();
            showMessage("House renamed successfully.");
        }
    );
}

function addRoomData(name,width,height,x,y) {
    var room = {
        id:Date.now()+Math.floor(Math.random()*10000),
        name:name,
        width:width,
        height:height,
        x:x,
        y:y,
        wallColour:"#526b7a",
        floorColour:"#e8e5dc",
        objects:[]
    };
    house.rooms.push(room);
    return room;
}

/* ADD ROOM - CUSTOM MODAL */
function addHouseRoom() {
    if(!house || !house.id) {
        showMessage("Create a project first.");
        return;
    }
    document.getElementById("room-modal-title").textContent = "Add a Room";
    document.getElementById("room-modal-description").textContent = "Enter the name and dimensions of your new room.";
    document.getElementById("new-room-name").value = "Bedroom";
    document.getElementById("new-room-width").value = 12;
    document.getElementById("new-room-height").value = 12;
    document.getElementById("room-modal-error").textContent = "";
    document.getElementById("room-modal").classList.add("show");
    setTimeout(function(){document.getElementById("new-room-name").focus();},100);
}

function closeRoomModal() {
    document.getElementById("room-modal").classList.remove("show");
}

function submitRoomModal() {
    var name = document.getElementById("new-room-name").value.trim();
    var width = Number(document.getElementById("new-room-width").value);
    var height = Number(document.getElementById("new-room-height").value);

    if(!name) {
        document.getElementById("room-modal-error").textContent = "Enter a room name.";
        return;
    }
    if(!Number.isFinite(width)||!Number.isFinite(height)||width<5||height<5||width>60||height>60) {
        document.getElementById("room-modal-error").textContent = "Dimensions must be between 5 and 60 feet.";
        return;
    }

    var x = 0;
    var y = 0;
    house.rooms.forEach(function(room){x=Math.max(x,room.x+room.width);});
    if(x+width>100) {
        x=0;
        y=house.rooms.length ? Math.max.apply(null,house.rooms.map(function(room){return room.y+room.height;})) : 0;
    }

    var room = addRoomData(name.slice(0,50),width,height,x,y);
    closeRoomModal();
    renderHousePlan();
    renderSidebarProjects();
    openRoom(room.id);
    scheduleAutoSave();
    showMessage("Room added successfully.");
}
function renderHousePlan() {
    document.getElementById("house-title").textContent = house.name;
    var plan = document.getElementById("house-plan");
    var list = document.getElementById("house-room-list");
    plan.innerHTML = "";
    list.innerHTML = "";

    var maxX = 0;
    var maxY = 0;
    house.rooms.forEach(function(room){
        maxX=Math.max(maxX,room.x+room.width);
        maxY=Math.max(maxY,room.y+room.height);
    });

    plan.style.width=Math.max(400,maxX*PREVIEW_SCALE+50)+"px";
    plan.style.height=Math.max(220,maxY*PREVIEW_SCALE+50)+"px";

    house.rooms.forEach(function(room){
        var block=document.createElement("button");
        block.className="house-room-block";
        block.style.left=room.x*PREVIEW_SCALE+"px";
        block.style.top=room.y*PREVIEW_SCALE+"px";
        block.style.width=room.width*PREVIEW_SCALE+"px";
        block.style.height=room.height*PREVIEW_SCALE+"px";
        block.innerHTML="<strong></strong><span></span>";
        block.querySelector("strong").textContent=room.name;
        block.querySelector("span").textContent=room.width+" × "+room.height+" ft";
        block.onclick=function(){openRoom(room.id);};
        plan.appendChild(block);

        var card=document.createElement("button");
        card.className="room-list-card";
        card.innerHTML="<h4></h4><p></p><span>Open Room →</span>";
        card.querySelector("h4").textContent=room.name;
        card.querySelector("p").textContent=room.width+" × "+room.height+" ft · "+room.objects.length+" objects";
        card.onclick=function(){openRoom(room.id);};
        list.appendChild(card);
    });

    document.getElementById("house-room-total").textContent=house.rooms.length+" rooms";
    renderSidebarProjects();
}
function renameRoom(id) {
    var room=house.rooms.find(function(item){return item.id===id;});
    if(!room)return;
    openNameModal("Rename Room","Enter a new name for this room.",room.name,function(name){
        room.name=name.slice(0,50);
        if(activeRoomId===id) {
            document.getElementById("selected-room-title").textContent=room.name;
            document.getElementById("room-name").value=room.name;
            setHeading(room.name+" Designer");
        }
        renderHousePlan();
        renderSidebarProjects();
        scheduleAutoSave();
        showMessage("Room renamed.");
    });
}

function deleteRoom(id) {
    if(house.rooms.length<=1) {
        showMessage("A project must have at least one room.");
        return;
    }
    var room=house.rooms.find(function(item){return item.id===id;});
    if(!room)return;
    if(!confirm("Delete "+room.name+" and all its objects?"))return;

    house.rooms=house.rooms.filter(function(item){return item.id!==id;});
    if(activeRoomId===id) {
        activeRoomId=null;
        openRoom(house.rooms[0].id);
    }
    renderHousePlan();
    renderSidebarProjects();
    scheduleAutoSave();
    showMessage("Room deleted.");
}

function renameActiveRoom() {
    var room=getActiveRoom();
    if(room)renameRoom(room.id);
}

function deleteActiveRoom() {
    var room=getActiveRoom();
    if(room)deleteRoom(room.id);
}

function getActiveRoom() {
    return house.rooms.find(function(room){return room.id===activeRoomId;});
}

function openRoom(id) {
    var room = house.rooms.find(function(item){return item.id===id;});
    if(!room) return;

    activeRoomId = id;
    objects = room.objects;
    selectedId = null;
    currentWallColour = room.wallColour;
    currentFloorColour = room.floorColour;
    undoStack = [];
    redoStack = [];
    canvasZoom = 1;

    hideAllSections();
    document.getElementById("workspace").classList.remove("hidden");
    setHeading(room.name+" Designer");
    updateNavigation(1);

    document.getElementById("selected-room-title").textContent = room.name;
    document.getElementById("room-name").value = room.name;
    document.getElementById("room-width").value = room.width;
    document.getElementById("room-length").value = room.height;
    document.getElementById("wall-colour").value = room.wallColour;
    document.getElementById("floor-colour").value = room.floorColour;

    canvas.style.width = room.width*SCALE+"px";
    canvas.style.height = room.height*SCALE+"px";
    canvas.style.transform = "none";
    canvas.style.marginBottom = "0";
    canvas.style.borderColor = room.wallColour;
    canvas.style.backgroundColor = room.floorColour;

    document.getElementById("measurement-label").textContent = "Room: "+room.width+" × "+room.height+" ft";
    document.getElementById("active-tool-label").textContent = "Select a tool to begin";
    renderObjects();
    updateSelectedPanel();
    renderSidebarProjects();
}

function buildLibrary() {
    var library = document.getElementById("tool-library");
    library.innerHTML = "";

    var groups = {
        "STRUCTURE":["wall","room","door","window","stairs"],
        "LIVING ROOM":["sofa","armchair","tv","table"],
        "BEDROOM":["bed","wardrobe","bedside"],
        "KITCHEN & DINING":["cabinet","fridge","sink","dining","chair"],
        "OTHER":["lamp","plant","rug"]
    };

    Object.keys(groups).forEach(function(group){
        var heading = document.createElement("p");
        heading.className = "panel-label";
        heading.textContent = group;
        library.appendChild(heading);

        groups[group].forEach(function(key){
            var button = document.createElement("button");
            button.className = "tool-button";
            button.dataset.tool = key;
            button.innerHTML = "<span>▦</span>";
            button.appendChild(document.createTextNode(toolDetails[key].name));
            button.onclick = function(){setTool(key);};
            library.appendChild(button);
        });
    });
}

function filterLibrary(query) {
    var term = query.trim().toLowerCase();

    document.querySelectorAll(".tool-button[data-tool]").forEach(function(button){
        button.hidden = !button.textContent.toLowerCase().includes(term);
    });

    document.querySelectorAll("#tool-library .panel-label").forEach(function(label){
        var next = label.nextElementSibling;
        var visible = false;

        while(next && !next.classList.contains("panel-label")) {
            if(next.classList.contains("tool-button")&&!next.hidden) visible = true;
            next = next.nextElementSibling;
        }

        label.hidden = !visible;
    });
}

function getNextObjectId() {
    objectNumber = Math.max(objectNumber,Date.now())+1;
    return objectNumber;
}

function setTool(tool) {
    var details = toolDetails[tool];
    if(!details) return;

    document.querySelectorAll(".tool-button").forEach(function(button){button.classList.remove("active");});

    var button = document.querySelector('[data-tool="'+tool+'"]');
    if(button) button.classList.add("active");

    addObject(tool,canvas.clientWidth/2,canvas.clientHeight/2);
    document.getElementById("active-tool-label").textContent = "Added: "+details.name;
}

function addObject(tool,x,y) {
    var details = toolDetails[tool];
    if(!details) return;

    saveHistory();

    var obj = {
        id:getNextObjectId(),
        name:details.name,
        tool:tool,
        type:details.type,
        x:Math.max(0,Math.min(x-details.width/2,canvas.clientWidth-details.width)),
        y:Math.max(0,Math.min(y-details.height/2,canvas.clientHeight-details.height)),
        width:details.width,
        height:details.height,
        rotation:0,
        colour:details.colour,
        material:"solid",
        locked:false
    };

    objects.push(obj);
    selectedId = obj.id;
    syncRoomObjects();
    renderObjects();
    updateSelectedPanel();
    showMessage(details.name+" added.");
}

function syncRoomObjects() {
    var room = getActiveRoom();
    if(room) room.objects = objects;
}

function getObjectBounds(obj) {
    var radians = (Number(obj.rotation)||0)*Math.PI/180;
    var cos = Math.abs(Math.cos(radians));
    var sin = Math.abs(Math.sin(radians));
    return {width:obj.width*cos+obj.height*sin,height:obj.width*sin+obj.height*cos};
}

function clampObjectToCanvas(obj) {
    var bounds = getObjectBounds(obj);
    var scale = Math.min(1,canvas.clientWidth/bounds.width,canvas.clientHeight/bounds.height);

    if(scale<1) {
        obj.width = Math.max(10,Math.floor(obj.width*scale));
        obj.height = Math.max(10,Math.floor(obj.height*scale));
        bounds = getObjectBounds(obj);
    }

    var halfW = bounds.width/2;
    var halfH = bounds.height/2;
    var centerX = Number(obj.x)+Number(obj.width)/2;
    var centerY = Number(obj.y)+Number(obj.height)/2;

    centerX = Math.max(halfW,Math.min(centerX,canvas.clientWidth-halfW));
    centerY = Math.max(halfH,Math.min(centerY,canvas.clientHeight-halfH));

    obj.x = centerX-obj.width/2;
    obj.y = centerY-obj.height/2;
}

function renderObjects() {
    var note = canvas.querySelector(".canvas-note");
    if(note) note.style.display = objects.length?"none":"block";

    canvas.querySelectorAll(".design-object").forEach(function(item){item.remove();});

    objects.forEach(function(obj){
        var item = document.createElement("div");
        item.className = "design-object "+obj.type;
        item.dataset.id = obj.id;
        item.tabIndex = 0;
        item.setAttribute("role","button");
        item.setAttribute("aria-label",obj.name);
        item.style.left = obj.x+"px";
        item.style.top = obj.y+"px";
        item.style.width = obj.width+"px";
        item.style.height = obj.height+"px";
        item.style.backgroundColor = obj.colour;
        item.style.setProperty("--object-colour",obj.colour);
        item.style.transform = "rotate("+obj.rotation+"deg)";
        item.dataset.material = obj.material||"solid";

        ["wood","fabric","marble","metal"].forEach(function(material){
            item.classList.toggle("material-"+material,obj.material===material);
        });

        if(obj.id===selectedId) item.classList.add("selected");
        if(obj.locked) item.classList.add("locked");

        var label = document.createElement("span");
        label.className = "object-label";
        label.textContent = obj.type==="wall"?"":obj.name;
        item.appendChild(label);

        item.addEventListener("pointerdown",function(event){
            event.preventDefault();
            event.stopPropagation();

            selectedId = obj.id;
            updateSelectedPanel();

            canvas.querySelectorAll(".design-object").forEach(function(el){el.classList.remove("selected");});
            item.classList.add("selected");

            if(obj.locked) {showMessage("This object is locked.");return;}

            dragObject = obj;
            activePointerId = event.pointerId;
            dragHistorySaved = false;

            var rect = canvas.getBoundingClientRect();
            var sx = canvas.clientWidth/rect.width;
            var sy = canvas.clientHeight/rect.height;

            dragOffsetX = (event.clientX-rect.left)*sx-obj.x;
            dragOffsetY = (event.clientY-rect.top)*sy-obj.y;
            dragStartX = obj.x;
            dragStartY = obj.y;

            try {item.setPointerCapture(event.pointerId);} catch(error) {}
        });

        item.addEventListener("keydown",function(event){
            if(event.key==="Enter"||event.key===" ") {
                event.preventDefault();
                selectedId = obj.id;
                renderObjects();
                updateSelectedPanel();
            }
        });

        canvas.appendChild(item);
    });

    syncRoomObjects();
    updateInformation();
    updateLayersPanel();
    scheduleAutoSave();
}

document.addEventListener("pointermove",function(event){
    if(!dragObject||(activePointerId!==null&&event.pointerId!==activePointerId)) return;

    event.preventDefault();

    var rect = canvas.getBoundingClientRect();
    var sx = canvas.clientWidth/rect.width;
    var sy = canvas.clientHeight/rect.height;
    var x = (event.clientX-rect.left)*sx-dragOffsetX;
    var y = (event.clientY-rect.top)*sy-dragOffsetY;

    if(snapGrid) {x=Math.round(x/20)*20;y=Math.round(y/20)*20;}

    var bounds = getObjectBounds(dragObject);
    var halfW = (bounds.width-dragObject.width)/2;
    var halfH = (bounds.height-dragObject.height)/2;

    x = Math.max(halfW,Math.min(x,canvas.clientWidth-dragObject.width-halfW));
    y = Math.max(halfH,Math.min(y,canvas.clientHeight-dragObject.height-halfH));

    if((x!==dragStartX||y!==dragStartY)&&!dragHistorySaved) {
        saveHistory();
        dragHistorySaved = true;
    }

    dragObject.x = x;
    dragObject.y = y;

    var item = canvas.querySelector('[data-id="'+dragObject.id+'"]');
    if(item) {item.style.left=x+"px";item.style.top=y+"px";}
});

function finishDragging(event) {
    if(!dragObject) return;
    if(event&&activePointerId!==null&&event.pointerId!==activePointerId) return;

    dragObject = null;
    activePointerId = null;
    dragHistorySaved = false;
    syncRoomObjects();
    renderObjects();
}

document.addEventListener("pointerup",finishDragging);
document.addEventListener("pointercancel",finishDragging);

canvas.addEventListener("pointerdown",function(event){
    if(event.target===canvas||event.target.classList.contains("canvas-note")) {
        selectedId = null;
        renderObjects();
        updateSelectedPanel();
    }
});

function findSelectedObject() {
    return objects.find(function(obj){return obj.id===selectedId;});
}

/* LAYERS PANEL */

function updateLayersPanel() {
    const list = document.getElementById("layers-list");
    const count = document.getElementById("layer-count");

    if(!list||!count) return;

    count.textContent = objects.length+(objects.length===1?" object":" objects");
    list.innerHTML = "";

    if(!objects.length) {
        list.innerHTML = '<p class="layers-empty">No objects added yet.</p>';
        return;
    }

    objects.slice().reverse().forEach(function(obj){
        const item = document.createElement("div");
        item.className = "layer-item";

        if(obj.id===selectedId) item.classList.add("active");

        const selectButton = document.createElement("button");
        selectButton.className = "layer-select";
        selectButton.textContent = obj.name;
        selectButton.title = "Select "+obj.name;
        selectButton.onclick = function(){selectLayer(obj.id);};

        const frontButton = document.createElement("button");
        frontButton.className = "layer-action";
        frontButton.textContent = "↑";
        frontButton.title = "Bring to front";
        frontButton.onclick = function(){moveLayer(obj.id,"front");};

        const backButton = document.createElement("button");
        backButton.className = "layer-action";
        backButton.textContent = "↓";
        backButton.title = "Send to back";
        backButton.onclick = function(){moveLayer(obj.id,"back");};

        item.append(selectButton,frontButton,backButton);
        list.appendChild(item);
    });
}

function selectLayer(id) {
    selectedId = id;
    renderObjects();
    updateSelectedPanel();
}

function moveLayer(id,position) {
    const index = objects.findIndex(function(obj){return obj.id===id;});
    if(index===-1) return;

    if(position==="front"&&index===objects.length-1) return;
    if(position==="back"&&index===0) return;

    saveHistory();

    const selectedObject = objects.splice(index,1)[0];

    if(position==="front") objects.push(selectedObject);
    else objects.unshift(selectedObject);

    selectedId = id;
    renderObjects();
    updateSelectedPanel();

    showMessage(position==="front"?"Layer brought to front.":"Layer sent to back.");
}

function updateSelectedPanel() {
    var obj = findSelectedObject();

    document.getElementById("object-name").value = obj?obj.name:"";
    document.getElementById("object-colour").value = obj?obj.colour:"#aeb9bd";
    document.getElementById("object-width").value = obj?(obj.width/SCALE).toFixed(2):"";
    document.getElementById("object-height").value = obj?(obj.height/SCALE).toFixed(2):"";
    document.getElementById("object-rotation").value = obj?Math.round(obj.rotation||0):0;
    document.getElementById("rotation-value").textContent = obj?Math.round(obj.rotation||0):0;
    document.getElementById("object-material").value = obj?(obj.material||"solid"):"solid";

    document.getElementById("selected-measurement").textContent = obj
        ?"Object: "+(obj.width/SCALE).toFixed(1)+" × "+(obj.height/SCALE).toFixed(1)+" ft"
        :"No object selected";
}

function renameSelected() {
    var obj = findSelectedObject();
    var name = document.getElementById("object-name").value.trim();

    if(!obj||!name) {showMessage("Select an object and enter a name.");return;}

    saveHistory();
    obj.name = name.slice(0,60);
    renderObjects();
    updateSelectedPanel();
}

function changeObjectColour(colour) {
    var obj = findSelectedObject();
    if(!obj) return;
    saveHistory();
    obj.colour = colour;
    renderObjects();
}

function resizeSelected() {
    var obj = findSelectedObject();
    if(!obj) {showMessage("Select an object first.");return;}

    var width = Number(document.getElementById("object-width").value);
    var height = Number(document.getElementById("object-height").value);

    if(!Number.isFinite(width)||!Number.isFinite(height)||width<0.2||height<0.2||width>15||height>15) {
        showMessage("Enter dimensions between 0.2 and 15 feet.");
        return;
    }

    saveHistory();
    obj.width = width*SCALE;
    obj.height = height*SCALE;
    clampObjectToCanvas(obj);
    renderObjects();
    updateSelectedPanel();
    showMessage("Object dimensions updated.");
}

function rotateSelected() {
    var obj = findSelectedObject();
    if(!obj) return;

    saveHistory();
    obj.rotation = (obj.rotation+90)%360;
    clampObjectToCanvas(obj);
    renderObjects();
    updateSelectedPanel();
}

function previewRotation(value) {
    document.getElementById("rotation-value").textContent = value;
    var obj = findSelectedObject();
    var item = obj&&canvas.querySelector('[data-id="'+obj.id+'"]');
    if(item) item.style.transform = "rotate("+value+"deg)";
}

function applyRotation(value) {
    var obj = findSelectedObject();
    if(!obj) return;

    var rotation = ((Number(value)%360)+360)%360;
    if(rotation===Number(obj.rotation||0)) return;

    saveHistory();
    obj.rotation = rotation;
    clampObjectToCanvas(obj);
    renderObjects();
    updateSelectedPanel();
}

function changeObjectMaterial(material) {
    var obj = findSelectedObject();
    if(!obj) return;
    saveHistory();
    obj.material = material;
    renderObjects();
}

function removeSelected() {
    if(selectedId===null) return;

    saveHistory();
    objects = objects.filter(function(obj){return obj.id!==selectedId;});
    selectedId = null;
    syncRoomObjects();
    renderObjects();
    updateSelectedPanel();
    showMessage("Object deleted.");
}

function duplicateSelected() {
    var obj = findSelectedObject();
    if(!obj) return;

    saveHistory();

    var copy = JSON.parse(JSON.stringify(obj));
    copy.id = getNextObjectId();
    copy.x += 30;
    copy.y += 30;
    copy.name += " Copy";

    clampObjectToCanvas(copy);
    objects.push(copy);
    selectedId = copy.id;
    renderObjects();
    updateSelectedPanel();
}

function bringToFront() {
    const obj = findSelectedObject();

    if(!obj) {showMessage("Select an object first.");return;}

    const index = objects.findIndex(function(item){return item.id===selectedId;});

    if(index===objects.length-1) {
        showMessage("Object is already at the front.");
        return;
    }

    saveHistory();
    const selectedObject = objects.splice(index,1)[0];
    objects.push(selectedObject);

    renderObjects();
    updateSelectedPanel();
    showMessage("Object brought to front.");
}

function sendToBack() {
    const obj = findSelectedObject();

    if(!obj) {showMessage("Select an object first.");return;}

    const index = objects.findIndex(function(item){return item.id===selectedId;});

    if(index===0) {
        showMessage("Object is already at the back.");
        return;
    }

    saveHistory();
    const selectedObject = objects.splice(index,1)[0];
    objects.unshift(selectedObject);

    renderObjects();
    updateSelectedPanel();
    showMessage("Object sent to back.");
}

function toggleLock() {
    var obj = findSelectedObject();
    if(!obj) return;

    saveHistory();
    obj.locked = !obj.locked;
    renderObjects();
    showMessage(obj.locked?"Object locked.":"Object unlocked.");
}

function updateRoomSettings() {
    var room = getActiveRoom();
    if(!room) return;

    var width = Number(document.getElementById("room-width").value);
    var height = Number(document.getElementById("room-length").value);
    var name = document.getElementById("room-name").value.trim();

    if(!Number.isFinite(width)||!Number.isFinite(height)||width<5||height<5||width>60||height>60) {
        showMessage("Room dimensions must be between 5 and 60 feet.");
        return;
    }

    saveHistory();

    room.name = name.slice(0,50)||"My Room";
    room.width = width;
    room.height = height;

    document.getElementById("selected-room-title").textContent = room.name;
    setHeading(room.name+" Designer");
    canvas.style.width = width*SCALE+"px";
    canvas.style.height = height*SCALE+"px";
    document.getElementById("measurement-label").textContent = "Room: "+width+" × "+height+" ft";

    objects.forEach(clampObjectToCanvas);
    renderObjects();
    updateSelectedPanel();
    showMessage("Room settings updated.");
}

function changeWallColour(colour) {
    var room = getActiveRoom();
    if(!room) return;

    saveHistory();
    room.wallColour = currentWallColour = colour;
    canvas.style.borderColor = colour;
    scheduleAutoSave();
}

function changeFloorColour(colour) {
    var room = getActiveRoom();
    if(!room) return;

    saveHistory();
    room.floorColour = currentFloorColour = colour;
    canvas.style.backgroundColor = colour;
    scheduleAutoSave();
}

function toggleGrid() {
    showGrid = !showGrid;
    canvas.classList.toggle("no-grid",!showGrid);
    document.getElementById("grid-toggle").setAttribute("aria-pressed",String(showGrid));
}

function toggleSnap() {
    snapGrid = !snapGrid;
    document.getElementById("snap-toggle").textContent = "Snap: "+(snapGrid?"On":"Off");
    document.getElementById("snap-toggle").setAttribute("aria-pressed",String(snapGrid));
}

function updateInformation() {
    document.getElementById("object-total").textContent = objects.length+(objects.length===1?" object":" objects");
}

function zoomCanvas(change) {
    canvasZoom = Math.max(0.5,Math.min(1.5,Number((canvasZoom+change).toFixed(2))));
    canvas.style.transform = "scale("+canvasZoom+")";
    canvas.style.marginBottom = (canvas.clientHeight*(canvasZoom-1))+"px";
}

function resetCanvasZoom() {
    canvasZoom = 1;
    canvas.style.transform = "none";
    canvas.style.marginBottom = "0";
}

function getCurrentState() {
    var room = getActiveRoom();

    return JSON.stringify({
        room:JSON.parse(JSON.stringify(room)),
        selectedId:selectedId,
        objectNumber:objectNumber
    });
}

function saveHistory() {
    undoStack.push(getCurrentState());
    if(undoStack.length>40) undoStack.shift();
    redoStack = [];
}

function restoreState(state) {
    var data = JSON.parse(state);
    var index = house.rooms.findIndex(function(room){return room.id===data.room.id;});
    if(index<0) return;

    house.rooms[index] = data.room;
    activeRoomId = data.room.id;
    objects = house.rooms[index].objects;
    selectedId = data.selectedId;
    objectNumber = data.objectNumber;

    var room = getActiveRoom();

    document.getElementById("room-name").value = room.name;
    document.getElementById("room-width").value = room.width;
    document.getElementById("room-length").value = room.height;
    document.getElementById("wall-colour").value = room.wallColour;
    document.getElementById("floor-colour").value = room.floorColour;
    document.getElementById("selected-room-title").textContent = room.name;

    canvas.style.width = room.width*SCALE+"px";
    canvas.style.height = room.height*SCALE+"px";
    canvas.style.borderColor = room.wallColour;
    canvas.style.backgroundColor = room.floorColour;

    document.getElementById("measurement-label").textContent = "Room: "+room.width+" × "+room.height+" ft";

    renderObjects();
    updateSelectedPanel();
}

function undoAction() {
    if(!undoStack.length) {showMessage("Nothing to undo.");return;}
    redoStack.push(getCurrentState());
    restoreState(undoStack.pop());
}

function redoAction() {
    if(!redoStack.length) {showMessage("Nothing to redo.");return;}
    undoStack.push(getCurrentState());
    restoreState(redoStack.pop());
}

/* CLEAR CANVAS - CUSTOM CONFIRMATION */

function clearCanvas() {
    if(!objects.length) {
        showMessage("Canvas is already empty.");
        return;
    }

    openCustomDialog(
        "Clear Canvas?",
        "Are you sure you want to remove all objects from this room?",
        [],
        function() {
            saveHistory();
            objects = [];
            selectedId = null;
            syncRoomObjects();
            renderObjects();
            updateSelectedPanel();
            showMessage("Canvas cleared.");
        },
        "Clear Canvas"
    );
}

function createHouseThumbnail(sourceHouse) {
    var rooms = sourceHouse.rooms||[];
    var width = 480;
    var height = 300;
    var thumb = document.createElement("canvas");

    thumb.width = width;
    thumb.height = height;

    var ctx = thumb.getContext("2d");
    ctx.fillStyle = "#f0f0eb";
    ctx.fillRect(0,0,width,height);

    if(!rooms.length) return thumb.toDataURL("image/jpeg",0.65);

    var maxX = Math.max.apply(null,rooms.map(function(r){return r.x+r.width;}));
    var maxY = Math.max.apply(null,rooms.map(function(r){return r.y+r.height;}));
    var scale = Math.min((width-40)/maxX,(height-40)/maxY,12);
    var offsetX = (width-maxX*scale)/2;
    var offsetY = (height-maxY*scale)/2;

    rooms.forEach(function(room){
        var x = offsetX+room.x*scale;
        var y = offsetY+room.y*scale;
        var w = room.width*scale;
        var h = room.height*scale;

        ctx.fillStyle = room.floorColour||"#e8e5dc";
        ctx.fillRect(x,y,w,h);
        ctx.strokeStyle = "#526b7a";
        ctx.lineWidth = 4;
        ctx.strokeRect(x,y,w,h);
        ctx.fillStyle = "#344448";
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(room.name,x+w/2,y+h/2,Math.max(20,w-8));
        ctx.font = "9px sans-serif";
        ctx.fillText(room.width+" × "+room.height+" ft",x+w/2,y+h/2+14);
    });

    return thumb.toDataURL("image/jpeg",0.7);
}

function saveDesign() {
    if(!house.rooms.length) {
        showMessage("Add a room before saving.");
        return;
    }

    openNameModal(
        "Save Your House",
        "Give your design a name before saving it.",
        house.name,
        function(name) {
            house.name = name.slice(0,80);
            house.updatedAt = Date.now();
            house.thumbnail = createHouseThumbnail(house);

            var index = savedDesigns.findIndex(function(item){return item.id===house.id;});

            if(index===-1) house.id = Date.now();

            var copy = JSON.parse(JSON.stringify(house));

            if(index>=0) savedDesigns[index] = copy;
            else savedDesigns.push(copy);

            if(!persistDesigns()) return;

            document.getElementById("house-title").textContent = house.name;
            updateDashboard();
            renderSidebarProjects();
            showMessage("House saved successfully.");
        }
    );
}

function saveCurrentProjectBeforeSwitch() {
    if(!house || !house.id || !house.rooms || !house.rooms.length) return true;

    var previousDesigns = savedDesigns.slice();
    var copy = JSON.parse(JSON.stringify(house));

    copy.updatedAt = Date.now();
    copy.thumbnail = createHouseThumbnail(copy);

    var index = savedDesigns.findIndex(function(item) {
        return item.id === copy.id;
    });

    if(index !== -1) {
        savedDesigns[index] = copy;
    } else {
        savedDesigns.push(copy);
    }

    if(!persistDesigns()) {
        savedDesigns = previousDesigns;
        return false;
    }

    return true;
}

function loadDesign(id) {
    if(house && house.id === id) return;

    var design = savedDesigns.find(function(item) {
        return item.id === id;
    });

    if(!design) return;

    // Save the currently active project before switching
    if(!saveCurrentProjectBeforeSwitch()) return;

    // Open the selected project
    var selectedDesign = savedDesigns.find(function(item) {
        return item.id === id;
    });

    if(!selectedDesign) return;

    house = JSON.parse(JSON.stringify(selectedDesign));

    if(!Array.isArray(house.rooms)) house.rooms = [];

    if(!house.rooms.length) {
        showMessage("This project has no rooms.");
        return;
    }

    house.rooms.forEach(function(room) {
        if(!Array.isArray(room.objects)) room.objects = [];
    });

    updateDashboard();
    renderSidebarProjects();
    showHousePlanner();

    showMessage("Project opened.");
}


/* DELETE PROJECT - CUSTOM CONFIRMATION */

function deleteDesign(id) {
    var design = savedDesigns.find(function(item){return item.id===id;});
    if(!design) return;

    openCustomDialog(
        "Delete Project?",
        "Are you sure you want to delete "+design.name+"? This action cannot be undone.",
        [],
        function() {
            savedDesigns = savedDesigns.filter(function(item){return item.id!==id;});

            if(!persistDesigns()) return;

            updateDashboard();
            updateProjects();
            showMessage("Project deleted.");
        },
        "Delete Project"
    );
}

function duplicateDesign(id) {
    var design = savedDesigns.find(function(item){return item.id===id;});
    if(!design) return;

    var copy = JSON.parse(JSON.stringify(design));
    copy.id = Date.now();
    copy.name += " Copy";
    copy.updatedAt = Date.now();

    savedDesigns.push(copy);

    if(!persistDesigns()) return;

    updateDashboard();
    updateProjects();
}

/* RENAME PROJECT - EXISTING NAME MODAL */

function renameDesign(id) {
    var design = savedDesigns.find(function(item){return item.id===id;});
    if(!design) return;

    openNameModal(
        "Rename Project",
        "Enter a new name for this saved project.",
        design.name,
        function(name) {
            design.name = name.slice(0,80);

            if(!persistDesigns()) return;

            updateDashboard();
            updateProjects();
            showMessage("Project renamed successfully.");
        }
    );
}

function createDesignCard(design) {
    var card = document.createElement("div");
    card.className = "saved-card";

    var image = document.createElement("img");
    image.className = "project-thumb";
    image.alt = "Floor plan preview of "+design.name;
    image.src = design.thumbnail||createHouseThumbnail(design);

    var title = document.createElement("h4");
    title.textContent = design.name;

    var roomCount = (design.rooms||[]).length;
    var objectCount = (design.rooms||[]).reduce(function(total,room){
        return total+(room.objects||[]).length;
    },0);

    var info = document.createElement("p");
    info.textContent = roomCount+" rooms · "+objectCount+" objects";

    var open = document.createElement("button");
    open.textContent = "Open";
    open.onclick = function(){loadDesign(design.id);};

    var duplicate = document.createElement("button");
    duplicate.textContent = "Duplicate";
    duplicate.onclick = function(){duplicateDesign(design.id);};

    var rename = document.createElement("button");
    rename.textContent = "Rename";
    rename.onclick = function(){renameDesign(design.id);};

    var remove = document.createElement("button");
    remove.textContent = "Delete";
    remove.onclick = function(){deleteDesign(design.id);};

    card.append(image,title,info,open,duplicate,rename,remove);
    return card;
}
function updateDashboard() {
    document.getElementById("project-count").textContent = savedDesigns.length;

    document.getElementById("room-count").textContent = savedDesigns.reduce(function(total,d){
        return total+(d.rooms||[]).length;
    },0);

    document.getElementById("object-count").textContent = savedDesigns.reduce(function(total,d){
        return total+(d.rooms||[]).reduce(function(n,r){return n+(r.objects||[]).length;},0);
    },0);

    var recent = document.getElementById("recent-designs");
    recent.innerHTML = "";

    savedDesigns.slice().sort(function(a,b){
        return (b.updatedAt||b.id)-(a.updatedAt||a.id);
    }).slice(0,3).forEach(function(design){
        recent.appendChild(createDesignCard(design));
    });

    if(!savedDesigns.length) {
        recent.innerHTML = "<p class='muted'>No saved houses yet. Create your first house.</p>";
    }

    renderSidebarProjects();
}

function updateProjects() {
    var list = document.getElementById("all-projects");
    var query = document.getElementById("project-search").value.trim().toLowerCase();
    var sort = document.getElementById("project-sort").value;

    var filtered = savedDesigns.filter(function(design){
        return design.name.toLowerCase().includes(query);
    });

    if(sort==="name") filtered.sort(function(a,b){return a.name.localeCompare(b.name);});
    else if(sort==="oldest") filtered.sort(function(a,b){return a.id-b.id;});
    else filtered.sort(function(a,b){return b.id-a.id;});

    list.innerHTML = "";

    filtered.forEach(function(design){
        list.appendChild(createDesignCard(design));
    });

    if(!filtered.length) {
        list.innerHTML = "<p class='muted'>No matching projects found.</p>";
    }
}

function scheduleAutoSave() {
    if(document.getElementById("workspace").classList.contains("hidden")) return;

    clearTimeout(autoSaveTimer);

    autoSaveTimer = setTimeout(function(){
        try {
            house.updatedAt = Date.now();
            localStorage.setItem("homeDesignDraft",JSON.stringify(house));

            var status = document.getElementById("active-tool-label");
            if(status&&!status.textContent.startsWith("Added:")) {
                status.textContent = "Draft auto-saved";
            }
        } catch(error) {
            console.warn("Draft could not be saved:",error);
        }
    },600);
}

/* RESTORE DRAFT - CUSTOM CONFIRMATION */

function restoreAutoSaveDraft() {
    var draft = readStorage("homeDesignDraft",null);

    if(!draft || !Array.isArray(draft.rooms) || !draft.rooms.length) return;

    // Check whether the draft is already saved
    var saved = savedDesigns.find(function(item) {
        return item.id === draft.id;
    });

    if(saved) {
        var savedCopy = JSON.parse(JSON.stringify(saved));
        var draftCopy = JSON.parse(JSON.stringify(draft));

        delete savedCopy.updatedAt;
        delete draftCopy.updatedAt;
        delete savedCopy.thumbnail;
        delete draftCopy.thumbnail;

        if(JSON.stringify(savedCopy) === JSON.stringify(draftCopy)) {
            localStorage.removeItem("homeDesignDraft");
            return;
        }
    }

    // Restore only when there are actual unsaved changes
    openCustomDialog(
        "Restore Previous Design?",
        "A recent unsaved house design was found. Would you like to restore it?",
        [],
        function() {
            house = draft;

            house.rooms.forEach(function(room) {
                if(!Array.isArray(room.objects)) room.objects = [];
            });

            showHousePlanner();
            showMessage("Draft restored.");
        },
        "Restore"
    );
}


function exportPNG() {
    if(typeof html2canvas==="undefined") {
        showMessage("Export library unavailable.");
        return;
    }

    html2canvas(canvas,{scale:2,backgroundColor:null}).then(function(image){
        var link = document.createElement("a");
        link.download = (getActiveRoom().name||"room").replace(/\s+/g,"-")+"-design.png";
        link.href = image.toDataURL("image/png");
        link.click();
        showMessage("PNG exported.");
    }).catch(function(){showMessage("PNG export failed.");});
}

function exportPDF() {
    if(typeof html2canvas==="undefined"||!window.jspdf) {
        showMessage("PDF library unavailable.");
        return;
    }

    html2canvas(canvas,{scale:2,backgroundColor:null}).then(function(image){
        var pdf = new window.jspdf.jsPDF("landscape","mm","a4");
        var pageWidth = pdf.internal.pageSize.getWidth();
        var pageHeight = pdf.internal.pageSize.getHeight();
        var ratio = Math.min((pageWidth-20)/image.width,(pageHeight-35)/image.height);
        var width = image.width*ratio;
        var height = image.height*ratio;

        pdf.setFontSize(16);
        pdf.text(getActiveRoom().name+" - "+house.name,10,12);
        pdf.addImage(image.toDataURL("image/png"),"PNG",(pageWidth-width)/2,20,width,height);
        pdf.save(house.name.replace(/\s+/g,"-")+"-"+getActiveRoom().name.replace(/\s+/g,"-")+".pdf");
    }).catch(function(){showMessage("PDF export failed.");});
}

function printDesign() {
    window.print();
}

function applyTheme(theme) {
    var dark = theme==="dark";

    document.body.classList.toggle("dark-theme",dark);
    document.getElementById("theme-icon").textContent = dark?"☀":"☾";
    document.getElementById("theme-text").textContent = dark?"Light Mode":"Dark Mode";
    document.getElementById("theme-toggle").setAttribute("aria-pressed",String(dark));

    try {localStorage.setItem("homeDesignTheme",theme);} catch(error) {}
}

function toggleTheme() {
    applyTheme(document.body.classList.contains("dark-theme")?"light":"dark");
}

document.addEventListener("keydown",function(event){
    var active = document.activeElement;
    var tag = active&&active.tagName?active.tagName:"";

    if(["INPUT","TEXTAREA","SELECT"].includes(tag)) return;

    if(event.key==="Delete") {event.preventDefault();removeSelected();}
    if(event.ctrlKey&&event.key.toLowerCase()==="z") {event.preventDefault();undoAction();}
    if(event.ctrlKey&&event.key.toLowerCase()==="y") {event.preventDefault();redoAction();}
    if(event.ctrlKey&&event.key.toLowerCase()==="d") {event.preventDefault();duplicateSelected();}
});

/* CUSTOM DIALOG SYSTEM */

function createCustomDialog() {
    if(document.getElementById("custom-dialog")) return;

    var style = document.createElement("style");

    style.textContent = `
        #custom-dialog{position:fixed;inset:0;background:rgba(20,28,32,.48);display:none;align-items:center;justify-content:center;padding:20px;z-index:10000}
        #custom-dialog.show{display:flex}
        .custom-dialog-card{width:100%;max-width:420px;background:var(--panel,#fff);color:var(--text,#263238);border:1px solid var(--border,#e1e6e3);border-radius:16px;padding:26px;box-shadow:0 18px 55px rgba(0,0,0,.2);animation:customDialogIn .2s ease}
        .custom-dialog-card h2{font-size:21px;margin:0 0 8px}
        .custom-dialog-description{font-size:14px;line-height:1.55;color:var(--muted,#78858a);margin:0 0 20px}
        .custom-dialog-field{display:block;margin:14px 0}
        .custom-dialog-field span{display:block;font-size:13px;font-weight:600;margin-bottom:7px}
        .custom-dialog-field input{box-sizing:border-box;width:100%;padding:12px;border:1px solid var(--border,#e1e6e3);border-radius:9px;background:var(--bg,#f5f6f4);color:var(--text,#263238);font:inherit;outline:none}
        .custom-dialog-field input:focus{border-color:var(--accent,#526d73);box-shadow:0 0 0 3px rgba(82,109,115,.12)}
        .custom-dialog-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:22px}
        .custom-dialog-actions button{padding:10px 17px;border:1px solid var(--border,#e1e6e3);border-radius:8px;background:var(--surface,#f0f2ef);color:var(--text,#263238);font:inherit;font-weight:600;cursor:pointer}
        .custom-dialog-actions .custom-dialog-primary{background:var(--accent,#526d73);color:#fff;border-color:var(--accent,#526d73)}
        .custom-dialog-actions .custom-dialog-danger{background:#a94b4b;color:#fff;border-color:#a94b4b}
        .custom-dialog-error{font-size:13px;color:#c04444;margin-top:10px;min-height:16px}
        @keyframes customDialogIn{from{opacity:0;transform:translateY(10px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}
        @media(max-width:480px){.custom-dialog-card{padding:20px}.custom-dialog-actions button{flex:1}}
    `;

    document.head.appendChild(style);

    var overlay = document.createElement("div");
    overlay.id = "custom-dialog";

    overlay.innerHTML = `
        <div class="custom-dialog-card" role="dialog" aria-modal="true">
            <h2 id="custom-dialog-title"></h2>
            <p class="custom-dialog-description" id="custom-dialog-description"></p>
            <div id="custom-dialog-fields"></div>
            <div class="custom-dialog-error" id="custom-dialog-error"></div>
            <div class="custom-dialog-actions">
                <button type="button" id="custom-dialog-cancel">Cancel</button>
                <button type="button" id="custom-dialog-submit" class="custom-dialog-primary">Confirm</button>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);

    overlay.addEventListener("click",function(event){
        if(event.target===overlay) closeCustomDialog();
    });

    document.getElementById("custom-dialog-cancel").onclick = closeCustomDialog;

    document.getElementById("custom-dialog-submit").onclick = submitCustomDialog;

    document.addEventListener("keydown",function(event){
        if(event.key==="Escape"&&overlay.classList.contains("show")) {
            closeCustomDialog();
        }

        if(event.key==="Enter"&&overlay.classList.contains("show")) {
            var active = document.activeElement;
            if(active&&active.tagName==="INPUT") {
                event.preventDefault();
                submitCustomDialog();
            }
        }
    });
}

function openCustomDialog(title,description,fields,callback,buttonText) {
    createCustomDialog();

    var overlay = document.getElementById("custom-dialog");
    var fieldContainer = document.getElementById("custom-dialog-fields");
    var submitButton = document.getElementById("custom-dialog-submit");

    document.getElementById("custom-dialog-title").textContent = title;
    document.getElementById("custom-dialog-description").textContent = description;
    document.getElementById("custom-dialog-error").textContent = "";

    fieldContainer.innerHTML = "";

    (fields||[]).forEach(function(field){
        var label = document.createElement("label");
        label.className = "custom-dialog-field";

        var caption = document.createElement("span");
        caption.textContent = field.label;

        var input = document.createElement("input");
        input.id = "custom-field-"+field.id;
        input.type = field.type||"text";
        input.value = field.value||"";
        input.required = !!field.required;

        if(field.min!==undefined) input.min = field.min;
        if(field.max!==undefined) input.max = field.max;
        if(field.step!==undefined) input.step = field.step;

        label.append(caption,input);
        fieldContainer.appendChild(label);
    });

    customDialogCallback = callback;

    submitButton.textContent = buttonText||"Confirm";
    submitButton.className = "custom-dialog-primary";

    if(buttonText==="Delete"||buttonText==="Delete Project") {
        submitButton.className = "custom-dialog-danger";
    }

    overlay.classList.add("show");

    var firstInput = fieldContainer.querySelector("input");
    if(firstInput) {
        setTimeout(function(){firstInput.focus();},100);
    } else {
        document.getElementById("custom-dialog-cancel").focus();
    }
}

function closeCustomDialog() {
    var overlay = document.getElementById("custom-dialog");
    if(overlay) overlay.classList.remove("show");
    customDialogCallback = null;
}

function submitCustomDialog() {
    var overlay = document.getElementById("custom-dialog");
    if(!overlay||!overlay.classList.contains("show")) return;

    var inputs = overlay.querySelectorAll(".custom-dialog-field input");
    var values = {};

    for(var i=0;i<inputs.length;i++) {
        var input = inputs[i];

        if(input.required&&!input.value.trim()) {
            document.getElementById("custom-dialog-error").textContent = "Please complete all required fields.";
            input.focus();
            return;
        }

        if(input.type==="number") {
            var number = Number(input.value);

            if(!Number.isFinite(number)||input.value.trim()===""||
               (input.min!==""&&number<Number(input.min))||
               (input.max!==""&&number>Number(input.max))) {
                document.getElementById("custom-dialog-error").textContent =
                    "Please enter valid dimensions within the allowed range.";
                input.focus();
                return;
            }
        }

        values[input.id.replace("custom-field-","")] = input.value;
    }

    var callback = customDialogCallback;
    closeCustomDialog();

    if(callback) callback(values);
}

/* EXISTING HOUSE NAME MODAL */

let nameModalCallback = null;

function openNameModal(title,description,defaultName,callback) {
    const modal = document.getElementById("name-modal");
    const input = document.getElementById("house-name-input");

    document.getElementById("modal-title").textContent = title;
    document.getElementById("modal-description").textContent = description;
    document.getElementById("modal-error").textContent = "";

    input.value = defaultName||"";
    nameModalCallback = callback;

    modal.classList.add("show");

    setTimeout(function(){
        input.focus();
        input.select();
    },100);
}

function closeNameModal() {
    document.getElementById("name-modal").classList.remove("show");
    nameModalCallback = null;
}

function submitNameModal() {
    const input = document.getElementById("house-name-input");
    const name = input.value.trim();

    if(!name) {
        document.getElementById("modal-error").textContent = "Please enter a name.";
        input.focus();
        return;
    }

    const callback = nameModalCallback;
    closeNameModal();

    if(callback) callback(name);
}

document.getElementById("house-name-input").addEventListener("keydown",function(event){
    if(event.key==="Enter") submitNameModal();
    if(event.key==="Escape") closeNameModal();
});

/* START APPLICATION */

buildLibrary();

var theme = "light";

try {
    theme = localStorage.getItem("homeDesignTheme")||"light";
} catch(error) {}

applyTheme(theme);
updateDashboard();
showDashboard();
restoreAutoSaveDraft();
function toggleSidebar() {
    var sidebar=document.getElementById("sidebar");
    if(window.innerWidth<=700) {
        sidebar.classList.toggle("mobile-open");
    } else {
        sidebar.classList.toggle("collapsed");
    }
}

function renderSidebarProjects() {
    var container=document.getElementById("sidebar-projects");
    if(!container)return;
    container.innerHTML="";

    var projects=savedDesigns.slice();
    if(house && house.id && house.rooms.length && !projects.some(function(p){return p.id===house.id;})) {
        projects.unshift(house);
    } else if(house && house.id) {
        projects=projects.map(function(p){return p.id===house.id?house:p;});
    }

    if(!projects.length) {
        container.innerHTML='<p class="sidebar-empty">No projects yet.</p>';
        return;
    }

    projects.forEach(function(project){
        var wrapper=document.createElement("div");
        wrapper.className="sidebar-project";
        var head=document.createElement("div");
        head.className="sidebar-project-head";

        var open=document.createElement("button");
        open.className="sidebar-project-open";
        var arrow=document.createElement("span");
        arrow.className="project-chevron";
        arrow.textContent="›";
        var name=document.createElement("span");
        name.className="sidebar-project-name";
        name.textContent=project.name;
        open.append(arrow,name);

        var actions=document.createElement("div");
        actions.className="sidebar-project-actions";
        var overview=document.createElement("button");
        overview.textContent="↗";
        overview.title="Open house overview";
        overview.onclick=function(){
            if(house.id!==project.id)loadDesign(project.id);
            showHousePlanner();
        };
        actions.appendChild(overview);
        head.append(open,actions);

        var rooms=document.createElement("div");
        rooms.className="sidebar-room-list";

        (project.rooms||[]).forEach(function(room){
            var roomButton=document.createElement("button");
            roomButton.className="sidebar-room";
            if(project.id===house.id && room.id===activeRoomId)roomButton.classList.add("active");
            var dot=document.createElement("span");
            dot.className="sidebar-room-dot";
            var roomName=document.createElement("span");
            roomName.textContent=room.name;
            roomButton.append(dot,roomName);
            roomButton.onclick=function(){
                if(house.id!==project.id)loadDesign(project.id);
                openRoom(room.id);
                document.getElementById("sidebar").classList.remove("mobile-open");
            };
            rooms.appendChild(roomButton);
        });

        open.onclick=function(){
            wrapper.classList.toggle("open");
            if(house.id!==project.id) {
                loadDesign(project.id);
                showHousePlanner();
            } else {
                showHousePlanner();
            }
        };

        wrapper.append(head,rooms);
        if(project.id===house.id)wrapper.classList.add("open");
        container.appendChild(wrapper);
    });
}