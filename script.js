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


/* ===== FURNITURE DIMENSION HELPER ===== */

function furniture(name,widthFt,heightFt,colour,type){
    return {
        name:name,
        width:Math.round(widthFt*SCALE*0.65),
        height:Math.round(heightFt*SCALE*0.65),
        colour:colour,
        type:type
    };
}

/* ===== COMPLETE TOOL DETAILS ===== */

var toolDetails={

    /* STRUCTURE */
    wall:{name:"Wall",width:180,height:12,colour:"#52616a",type:"wall"},
    room:{name:"Room",width:180,height:135,colour:"#ffffff55",type:"room"},
    door:{name:"Door",width:36,height:8,colour:"#c6a77d",type:"door"},
    window:{name:"Window",width:48,height:8,colour:"#b9d7e2",type:"window"},
    stairs:{name:"Stairs",width:90,height:45,colour:"#c5c9c5",type:"stairs"},

    /* LIVING ROOM */
    sofa:furniture("Sofa",6,3,"#aebdc2","sofa"),
    sectional:furniture("Sectional Sofa",8,5,"#aebdc2","sectional"),
    loveseat:furniture("Two-Seater Sofa",5,3,"#aebdc2","loveseat"),
    armchair:furniture("Armchair",2.8,2.8,"#b8c3bd","armchair"),
    recliner:furniture("Recliner",3,3.2,"#aebdc2","recliner"),
    tv:furniture("TV",3.5,0.35,"#65777b","tv"),
    tvconsole:furniture("TV Console",4.5,1.3,"#b49b7c","tvconsole"),
    table:furniture("Coffee Table",3,1.8,"#b99c79","table"),
    endtable:furniture("End Table",1.5,1.5,"#b99c79","endtable"),
    bookshelf:furniture("Bookshelf",2.5,1.2,"#b49b7c","bookshelf"),
    floorlamp:furniture("Floor Lamp",1,1,"#d6c59c","floorlamp"),
    lamp:furniture("Table Lamp",0.8,0.8,"#d6c59c","lamp"),
    plant:furniture("Indoor Plant",1.2,1.2,"#91a98e","plant"),
    rug:furniture("Area Rug",5,4,"#c9c1b3","rug"),

    /* BEDROOM */
    bed:furniture("Double Bed",5,6.5,"#d7dcd8","bed"),
    singlebed:furniture("Single Bed",3,6.5,"#d7dcd8","singlebed"),
    doublebed:furniture("Double Bed",5,6.5,"#d7dcd8","doublebed"),
    kingbed:furniture("King Bed",6.3,6.7,"#d7dcd8","kingbed"),
    wardrobe:furniture("Wardrobe",4,2,"#c4ad91","wardrobe"),
    bedside:furniture("Bedside Table",1.5,1.3,"#c2ad91","bedside"),
    dresser:furniture("Dresser",3,1.5,"#c4ad91","dresser"),
    mirror:furniture("Mirror",1.5,0.3,"#c4d9df","mirror"),
    desk:furniture("Study Desk",3.5,2,"#b99c79","desk"),
    laundrybasket:furniture("Laundry Basket",1.2,1.2,"#c4c9c4","laundrybasket"),

    /* KITCHEN */
    cabinet:furniture("Kitchen Cabinet",2.5,1.5,"#c4ad91","cabinet"),
    basecabinet:furniture("Base Cabinet",2.5,1.8,"#c4ad91","basecabinet"),
    wallcabinet:furniture("Wall Cabinet",2.5,1,"#c4ad91","wallcabinet"),
    countertop:furniture("Countertop",4,2,"#c5c5bd","countertop"),
    sink:furniture("Kitchen Sink",2,1.5,"#dce4e2","sink"),
    stove:furniture("Cooking Stove",2,2,"#9ca7a7","stove"),
    fridge:furniture("Refrigerator",2.5,2.5,"#e5e8e7","fridge"),
    microwave:furniture("Microwave",1.5,1.2,"#aeb8b9","microwave"),
    dishwasher:furniture("Dishwasher",2,2,"#dce1df","dishwasher"),
    island:furniture("Kitchen Island",4,2.5,"#c4ad91","island"),
    pantry:furniture("Pantry Cabinet",2,1.5,"#c4ad91","pantry"),

    /* DINING ROOM */
    dining:furniture("Dining Table",4,3,"#b99c79","dining"),
    chair:furniture("Dining Chair",1.5,1.5,"#c2ad91","chair"),
    bench:furniture("Dining Bench",3,1.3,"#b99c79","bench"),
    sideboard:furniture("Sideboard",4,1.5,"#b49b7c","sideboard"),
    stool:furniture("Kitchen Stool",1.2,1.2,"#b99c79","stool"),

    /* BATHROOM */
    toilet:furniture("Toilet",1.5,2.5,"#f0f3f2","toilet"),
    washbasin:furniture("Wash Basin",2,1.5,"#dce4e2","washbasin"),
    bathroomcabinet:furniture("Bathroom Cabinet",2,1.2,"#c4c9c4","bathroomcabinet"),
    bathtub:furniture("Bathtub",5,2.5,"#dce8e9","bathtub"),
    shower:furniture("Shower Area",3,3,"#c5dce0","shower"),
    towelrack:furniture("Towel Rack",2,0.4,"#aab5b9","towelrack"),

    /* OFFICE */
    officechair:furniture("Office Chair",2,2,"#aebdc2","officechair"),
    filingcabinet:furniture("Filing Cabinet",1.5,1.5,"#aeb8b9","filingcabinet"),
    computer:furniture("Computer",1.5,1,"#65777b","computer"),

    /* UTILITY ROOM */
    washingmachine:furniture("Washing Machine",2,2.2,"#dce1df","washingmachine"),
    dryer:furniture("Clothes Dryer",2,2.2,"#dce1df","dryer"),
    storagecabinet:furniture("Storage Cabinet",2.5,1.5,"#c4ad91","storagecabinet"),

    /* SHOE STORAGE */
    shoerack:furniture("Shoe Rack",2.5,1,"#b49b7c","shoerack"),

    /* BALCONY */
    bistrotable:furniture("Bistro Table",2,2,"#b99c79","bistrotable"),
    outdoorchair:furniture("Outdoor Chair",1.8,1.8,"#aebdc2","outdoorchair"),
    planter:furniture("Planter",1.5,1.5,"#91a98e","planter")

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
        "",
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
    document.getElementById("new-room-name").value = "";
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
        block.querySelector("span").textContent = formatRoomSize(room.width,room.height);
        block.onclick=function(){openRoom(room.id);};
        plan.appendChild(block);

        var card=document.createElement("button");
        card.className="room-list-card";
        card.innerHTML="<h4></h4><p></p><span>Open Room →</span>";
        card.querySelector("h4").textContent=room.name;
        card.querySelector("p").textContent = formatRoomSize(room.width,room.height)+" · "+room.objects.length+" objects";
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
        renderRoomSuggestions();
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
    document.getElementById("measurement-label").textContent = "Room: "+formatRoomSize(room.width,room.height);
    document.getElementById("active-tool-label").textContent = "Select a tool to begin";
    renderObjects();
    updateSelectedPanel();
    renderRoomSuggestions();
    renderSidebarProjects();
}
function buildLibrary() {
    var library = document.getElementById("tool-library");
    library.innerHTML = "";

    var groups = {
        "STRUCTURE":["wall","room","door","window","stairs"],
        "LIVING ROOM":["sofa","sectional","loveseat","armchair","recliner","tv","tvconsole","table","endtable","bookshelf","floorlamp"],
        "BEDROOM":["bed","singlebed","doublebed","kingbed","wardrobe","bedside","dresser","mirror","desk","laundrybasket"],
        "KITCHEN":["cabinet","basecabinet","wallcabinet","countertop","sink","stove","fridge","microwave","dishwasher","island","pantry"],
        "DINING ROOM":["dining","chair","bench","sideboard","stool"],
        "BATHROOM":["toilet","washbasin","bathroomcabinet","bathtub","shower","towelrack"],
        "OFFICE & STUDY":["desk","officechair","computer","filingcabinet"],
        "UTILITY ROOM":["washingmachine","dryer","storagecabinet","laundrybasket"],
        "SHOE STORAGE":["shoerack"],
        "BALCONY":["bistrotable","outdoorchair","planter"],
        "DECORATION":["lamp","plant","rug"]
    };

    Object.keys(groups).forEach(function(group,index) {
        var section = document.createElement("div");
        section.className = "library-section";

        var heading = document.createElement("button");
        heading.className = "library-heading";
        heading.innerHTML = "<span>"+group+"</span><span class='library-arrow'>&#9662;</span>";

        var content = document.createElement("div");
        content.className = "library-items";
        content.style.display = "none";

        heading.onclick = function() {
            var isOpen = content.style.display === "block";
            content.style.display = isOpen ? "none" : "block";
            heading.querySelector(".library-arrow").innerHTML = isOpen ? "&#9662;" : "&#9652;";
            heading.classList.toggle("active",!isOpen);
        };

        groups[group].forEach(function(key) {
            var details = toolDetails[key];
            if(!details) return;

            var button = document.createElement("button");
            button.className = "tool-button";
            button.dataset.tool = key;
            button.innerHTML = "<span>▦</span>";
            button.appendChild(document.createTextNode(details.name));
            button.onclick = function() {
                setTool(key);
            };

            content.appendChild(button);
        });

        section.appendChild(heading);
        section.appendChild(content);
        library.appendChild(section);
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

function formatFeetInches(value) {
    var totalInches = Math.round(Number(value)*12);
    var feet = Math.floor(totalInches/12);
    var inches = totalInches%12;
    return feet+"' "+inches+'"';
}

function formatRoomSize(width,height) {
    return formatFeetInches(width)+" × "+formatFeetInches(height);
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
        ?"Object: "+formatRoomSize(obj.width/SCALE,obj.height/SCALE)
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
    document.getElementById("measurement-label").textContent = "Room: "+formatRoomSize(width,height);
    objects.forEach(clampObjectToCanvas);
    renderObjects();
    updateSelectedPanel();
    renderRoomSuggestions();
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
    document.getElementById("measurement-label").textContent = "Room: "+formatRoomSize(width,height);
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

    if(!Array.isArray(selectedDesign.rooms)||!selectedDesign.rooms.length) {
        showMessage("This project has no rooms.");
        return;
    }

    house = JSON.parse(JSON.stringify(selectedDesign));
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

    if(!design && (!house || house.id!==id)) return;

    var projectName = design ? design.name : house.name;

    openCustomDialog(
        "Delete Project?",
        "Are you sure you want to delete "+projectName+"? All rooms and furniture in this project will also be deleted. This action cannot be undone.",
        [],
        function() {
            savedDesigns = savedDesigns.filter(function(item){
                return item.id!==id;
            });

            if(!persistDesigns()) return;

            if(house && house.id===id) {
                house = {id:null,name:"My House",rooms:[]};
                activeRoomId = null;
                objects = [];
                selectedId = null;
                undoStack = [];
                redoStack = [];

                clearTimeout(autoSaveTimer);

                try {
                    var draft = readStorage("homeDesignDraft",null);
                    if(draft && draft.id===id) {
                        localStorage.removeItem("homeDesignDraft");
                    }
                } catch(error) {}

                showDashboard();
            }

            updateDashboard();
            updateProjects();
            renderSidebarProjects();

            showMessage("Project deleted successfully.");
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
    renderSidebarProjects();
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

/* ROOM DESIGN SUGGESTIONS */

function getRoomPurpose(name) {
    var value = name.toLowerCase();

    if(/living|lounge|family/.test(value)) return "living";
    if(/bedroom|master bed|guest room/.test(value)) return "bedroom";
    if(/kitchen/.test(value)) return "kitchen";
    if(/dining/.test(value)) return "dining";
    if(/bath|toilet|washroom/.test(value)) return "bathroom";
    if(/office|study|work/.test(value)) return "office";
    if(/balcony|terrace|verandah/.test(value)) return "balcony";
    if(/utility|laundry/.test(value)) return "utility";

    return "general";
}

function getRoomSuggestions(purpose,width,height) {
    var small = width < 10 || height < 10;
    var medium = width < 14 || height < 12;

    var designs = {
        living:[
            {
                name:"Modern Comfort",
                description:"A fully furnished living room with comfortable seating, entertainment and decorative furniture.",
                items:[
                    ["sofa",.5,.25],["armchair",.18,.48],["armchair",.82,.48],
                    ["tvconsole",.5,.08],["tv",.5,.08],["table",.5,.52],
                    ["endtable",.16,.25],["endtable",.84,.25],["rug",.5,.55],
                    ["bookshelf",.86,.78],["floorlamp",.12,.78],["plant",.88,.18]
                ]
            },
            {
                name:"Open & Spacious",
                description:"A spacious living room with essential furniture, additional seating and storage.",
                items:[
                    ["loveseat",.5,.24],["armchair",.18,.48],["tv",.5,.08],
                    ["tvconsole",.5,.08],["table",.5,.52],["endtable",.18,.25],
                    ["rug",.5,.55],["bookshelf",.84,.75],["floorlamp",.15,.80],
                    ["plant",.85,.18]
                ]
            },
            {
                name:"Family Lounge",
                description:"A complete family lounge with multiple seating options and shared entertainment space.",
                items:[
                    ["sectional",.5,.25],["armchair",.16,.62],["armchair",.84,.62],
                    ["tvconsole",.5,.08],["tv",.5,.08],["table",.5,.55],
                    ["endtable",.15,.28],["endtable",.85,.28],["rug",.5,.56],
                    ["bookshelf",.85,.82],["floorlamp",.12,.82],["plant",.88,.16]
                ]
            }
        ],

        bedroom:[
            {
                name:"Modern Bedroom",
                description:"A complete bedroom with sleeping, storage, dressing and decorative furniture.",
                items:[
                    ["doublebed",.5,.48],["bedside",.16,.42],["bedside",.84,.42],
                    ["wardrobe",.5,.12],["dresser",.82,.80],["mirror",.17,.80],
                    ["desk",.18,.15],["officechair",.18,.32],["lamp",.84,.15],
                    ["rug",.5,.75],["laundrybasket",.85,.85]
                ]
            },
            {
                name:"Minimal Bedroom",
                description:"A practical bedroom with essential sleeping, study and storage furniture.",
                items:[
                    ["singlebed",.35,.48],["bedside",.65,.48],["wardrobe",.80,.15],
                    ["desk",.25,.15],["officechair",.25,.32],["bookshelf",.80,.78],
                    ["lamp",.65,.15],["laundrybasket",.18,.82]
                ]
            },
            {
                name:"Comfort Bedroom",
                description:"A spacious bedroom with a large bed, dressing area and additional storage.",
                items:[
                    ["kingbed",.5,.46],["bedside",.15,.40],["bedside",.85,.40],
                    ["wardrobe",.5,.12],["dresser",.82,.78],["mirror",.17,.78],
                    ["desk",.18,.15],["officechair",.18,.30],["bookshelf",.82,.15],
                    ["rug",.5,.75],["lamp",.15,.18],["laundrybasket",.85,.88]
                ]
            }
        ],

        kitchen:[
            {
                name:"Functional Kitchen",
                description:"A complete kitchen with cooking, washing, refrigeration and storage furniture.",
                items:[
                    ["basecabinet",.18,.15],["basecabinet",.50,.15],
                    ["sink",.50,.15],["stove",.82,.15],["fridge",.18,.78],
                    ["wallcabinet",.50,.78],["cabinet",.82,.78],
                    ["microwave",.50,.90],["dishwasher",.82,.45],
                    ["countertop",.18,.45],["pantry",.82,.15]
                ]
            },
            {
                name:"Open Kitchen",
                description:"An open kitchen with an island, appliances and additional preparation space.",
                items:[
                    ["basecabinet",.18,.15],["sink",.50,.15],["stove",.82,.15],
                    ["fridge",.18,.80],["wallcabinet",.50,.80],
                    ["microwave",.82,.80],["dishwasher",.18,.45],
                    ["island",.60,.55],["stool",.84,.55],
                    ["pantry",.82,.25],["countertop",.18,.65]
                ]
            },
            {
                name:"Compact Kitchen",
                description:"A compact but well-equipped kitchen with essential appliances and storage.",
                items:[
                    ["basecabinet",.25,.15],["sink",.70,.15],["stove",.25,.75],
                    ["fridge",.70,.75],["wallcabinet",.50,.15],
                    ["microwave",.50,.75],["dishwasher",.25,.45],
                    ["countertop",.70,.45],["cabinet",.50,.90]
                ]
            }
        ],

        dining:[
            {
                name:"Classic Dining",
                description:"A furnished dining room with a central table, seating and storage.",
                items:[
                    ["dining",.5,.48],["chair",.5,.15],["chair",.5,.81],
                    ["chair",.17,.48],["chair",.83,.48],
                    ["sideboard",.82,.14],["bench",.5,.90],
                    ["plant",.15,.15],["lamp",.18,.82]
                ]
            },
            {
                name:"Open Dining",
                description:"An open dining arrangement with seating, storage and decorative elements.",
                items:[
                    ["dining",.5,.48],["chair",.5,.15],["chair",.5,.81],
                    ["chair",.17,.48],["chair",.83,.48],
                    ["sideboard",.82,.15],["plant",.18,.15],
                    ["lamp",.82,.82]
                ]
            },
            {
                name:"Family Dining",
                description:"A family dining room with additional seating and organised storage.",
                items:[
                    ["dining",.5,.45],["chair",.5,.12],["chair",.5,.80],
                    ["chair",.15,.45],["chair",.85,.45],
                    ["bench",.5,.90],["sideboard",.82,.15],
                    ["cabinet",.18,.15],["plant",.82,.82]
                ]
            }
        ],

        bathroom:[
            {
                name:"Essential Bathroom",
                description:"A furnished bathroom with essential fixtures and storage.",
                items:[
                    ["toilet",.20,.25],["washbasin",.75,.22],["shower",.73,.75],
                    ["bathroomcabinet",.20,.75],["towelrack",.50,.15],
                    ["mirror",.75,.45]
                ]
            },
            {
                name:"Modern Bathroom",
                description:"A modern bathroom with separate fixtures and additional storage.",
                items:[
                    ["toilet",.18,.22],["washbasin",.75,.22],["shower",.75,.75],
                    ["bathroomcabinet",.18,.75],["bathtub",.48,.75],
                    ["towelrack",.50,.15],["mirror",.75,.45]
                ]
            },
            {
                name:"Relaxing Bathroom",
                description:"A spacious bathroom with a bathtub, shower and storage furniture.",
                items:[
                    ["toilet",.18,.22],["washbasin",.82,.22],["bathtub",.5,.72],
                    ["shower",.82,.72],["bathroomcabinet",.18,.75],
                    ["towelrack",.50,.15],["mirror",.82,.45]
                ]
            }
        ],

        office:[
            {
                name:"Focused Workspace",
                description:"A complete study area with computer, seating, lighting and storage.",
                items:[
                    ["desk",.5,.25],["officechair",.5,.48],["computer",.5,.25],
                    ["bookshelf",.17,.18],["filingcabinet",.83,.18],
                    ["lamp",.17,.78],["plant",.83,.78]
                ]
            },
            {
                name:"Minimal Study",
                description:"A simple workspace with essential furniture and organised storage.",
                items:[
                    ["desk",.5,.25],["officechair",.5,.48],
                    ["computer",.5,.25],["lamp",.82,.20],
                    ["bookshelf",.18,.75],["filingcabinet",.82,.75]
                ]
            },
            {
                name:"Organised Office",
                description:"A fully equipped office with work furniture and multiple storage options.",
                items:[
                    ["desk",.5,.25],["officechair",.5,.48],["computer",.5,.25],
                    ["bookshelf",.17,.18],["bookshelf",.83,.18],
                    ["filingcabinet",.17,.78],["cabinet",.83,.78],
                    ["lamp",.50,.75],["plant",.85,.50]
                ]
            }
        ],

        balcony:[
            {
                name:"Cosy Balcony",
                description:"An outdoor seating area with plants, table and decorative furniture.",
                items:[
                    ["bistrotable",.5,.45],["outdoorchair",.20,.45],
                    ["outdoorchair",.80,.45],["planter",.18,.15],
                    ["plant",.82,.15],["plant",.18,.80],
                    ["lamp",.82,.80]
                ]
            },
            {
                name:"Green Balcony",
                description:"A greenery-focused balcony with multiple plants and comfortable seating.",
                items:[
                    ["planter",.5,.15],["planter",.18,.45],
                    ["plant",.82,.45],["plant",.18,.80],
                    ["plant",.82,.80],["outdoorchair",.5,.55],
                    ["bistrotable",.5,.85]
                ]
            },
            {
                name:"Relaxing Balcony",
                description:"A comfortable balcony with seating, greenery and a small table.",
                items:[
                    ["bench",.5,.25],["bistrotable",.5,.60],
                    ["outdoorchair",.18,.60],["planter",.18,.15],
                    ["plant",.82,.15],["plant",.82,.80],
                    ["outdoorchair",.5,.85]
                ]
            }
        ],

        utility:[
            {
                name:"Laundry Essentials",
                description:"A complete laundry area with washing equipment and storage.",
                items:[
                    ["washingmachine",.20,.25],["dryer",.50,.25],
                    ["storagecabinet",.80,.25],["laundrybasket",.20,.75],
                    ["cabinet",.80,.75],["shoerack",.50,.75]
                ]
            },
            {
                name:"Laundry & Storage",
                description:"A utility room with washing equipment and organised storage.",
                items:[
                    ["washingmachine",.20,.25],["dryer",.50,.25],
                    ["storagecabinet",.80,.25],["laundrybasket",.20,.75],
                    ["cabinet",.50,.75],["shoerack",.80,.75]
                ]
            },
            {
                name:"Multipurpose Utility",
                description:"A flexible utility room with laundry, shoe and general storage.",
                items:[
                    ["washingmachine",.20,.25],["storagecabinet",.50,.25],
                    ["shoerack",.80,.25],["laundrybasket",.20,.75],
                    ["cabinet",.50,.75],["dryer",.80,.75]
                ]
            }
        ],

        general:[
            {
                name:"Simple Multipurpose",
                description:"A flexible room with seating, study furniture and storage.",
                items:[
                    ["desk",.5,.25],["officechair",.5,.48],
                    ["loveseat",.5,.75],["cabinet",.18,.18],
                    ["bookshelf",.82,.18],["plant",.18,.82]
                ]
            },
            {
                name:"Open Layout",
                description:"An open room with seating, tables and decorative furniture.",
                items:[
                    ["loveseat",.5,.25],["armchair",.18,.55],
                    ["table",.5,.55],["endtable",.82,.55],
                    ["floorlamp",.18,.82],["plant",.82,.18]
                ]
            },
            {
                name:"Comfort Layout",
                description:"A comfortable multipurpose room with seating and storage.",
                items:[
                    ["sofa",.5,.25],["armchair",.18,.55],
                    ["table",.5,.55],["bookshelf",.82,.18],
                    ["cabinet",.18,.82],["plant",.82,.82]
                ]
            }
        ]
    };

    return (designs[purpose] || designs.general).map(function(option) {
        var items = option.items.slice();

        if(small) {
            items = items.filter(function(item) {
                return !["rug","plant","bookshelf","sideboard","bench","armchair","dresser","mirror","planter","floorlamp","filingcabinet"].includes(item[0]);
            });

            if(items.length > 6) items = items.slice(0,6);
        } else if(medium) {
            items = items.filter(function(item) {
                return !["sectional","bathtub","island"].includes(item[0]);
            });
        }

        return {
            name:option.name,
            description:option.description,
            items:items
        };
    });
}


function renderRoomSuggestions() {
    var room = getActiveRoom();
    var container = document.getElementById("room-suggestions");
    var sizeLabel = document.getElementById("suggestion-room-size");

    if(!room||!container) return;

    var purpose = getRoomPurpose(room.name);
    var suggestions = getRoomSuggestions(purpose,room.width,room.height);

    if(sizeLabel) {
        sizeLabel.textContent = formatRoomSize(room.width,room.height);
    }

    container.innerHTML = "";

    suggestions.forEach(function(suggestion,index) {
        var card = document.createElement("div");
        card.className = "suggestion-card";

        var heading = document.createElement("h4");
        heading.textContent = suggestion.name;

        var description = document.createElement("p");
        description.textContent = suggestion.description;

        var count = document.createElement("p");
        count.className = "suggestion-item-count";
        count.textContent = suggestion.items.length+" furniture items";

        var button = document.createElement("button");
        button.textContent = "Apply Design";
        button.onclick = function() {
            applyRoomSuggestion(index);
        };

        card.append(heading,description,count,button);
        container.appendChild(card);
    });
}

function applyRoomSuggestion(index) {
    var room = getActiveRoom();
    if(!room) return;

    var purpose = getRoomPurpose(room.name);
    var suggestions = getRoomSuggestions(purpose,room.width,room.height);
    var suggestion = suggestions[index];

    if(!suggestion) return;

    function apply() {
        saveHistory();

        var newObjects = [];
        var canvasWidth = room.width*SCALE;
        var canvasHeight = room.height*SCALE;

        suggestion.items.forEach(function(item) {
            var tool = item[0];
            var details = toolDetails[tool];

            if(!details) return;

            var width = details.width;
            var height = details.height;

            var obj = {
                id:getNextObjectId(),
                name:details.name,
                tool:tool,
                type:details.type,
                x:canvasWidth*item[1]-width/2,
                y:canvasHeight*item[2]-height/2,
                width:width,
                height:height,
                rotation:item[3]||0,
                colour:details.colour,
                material:"solid",
                locked:false
            };

            clampObjectToCanvas(obj);
            newObjects.push(obj);
        });

        objects = newObjects;
        selectedId = null;
        syncRoomObjects();
        renderObjects();
        updateSelectedPanel();
        showMessage(suggestion.name+" applied successfully.");
    }

    if(objects.length) {
        openCustomDialog(
            "Apply Room Design?",
            "This will replace the existing furniture in this room with the "+suggestion.name+" layout.",
            [],
            apply,
            "Apply Design"
        );
    } else {
        apply();
    }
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

    var button=document.getElementById("sidebar-toggle-icon");

    if(button) {
        button.innerHTML=sidebar.classList.contains("collapsed")?"&#10095;":"&#10094;";
        button.title=sidebar.classList.contains("collapsed")?"Expand sidebar":"Collapse sidebar";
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
            document.getElementById("sidebar").classList.remove("mobile-open");
        };

        var remove=document.createElement("button");
        remove.textContent="×";
        remove.title="Delete project";
        remove.className="sidebar-project-delete";

        remove.onclick=function(event){
            event.stopPropagation();
            deleteDesign(project.id);
        };

        actions.append(overview,remove);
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