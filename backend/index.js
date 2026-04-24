const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');

const server = express();
const serverPort = process.env.PORT || 5000;

server.use(cors());
server.use(bodyParser.json());

const U_ID = process.env.USER_ID || "john_doe_17091999"; 
const EMAIL = process.env.EMAIL_ID || "john.doe@college.edu";
const ROLL = process.env.ROLL_NUMBER || "21CS1001";

const parseTreeAndDetectAnomalies = (inputList) => {
    let badData = [];
    let repeatedLinks = [];
    let observedLinks = new Set();
    
    let relationships = [];
    let parentMapping = new Map(); 
    let forwardGraph = new Map();
    let allEntities = new Set();

    for (let i = 0; i < inputList.length; i++) {
        let rawItem = inputList[i].trim();
        let regexResult = /^([A-Z])->([A-Z])$/.exec(rawItem);
        
        if (regexResult === null) {
            badData.push(rawItem);
            continue;
        }

        let pNode = regexResult[1];
        let cNode = regexResult[2];
        
        if (pNode === cNode) {
            badData.push(rawItem);
            continue;
        }

        let linkKey = pNode + "->" + cNode;

        if (observedLinks.has(linkKey)) {
            if (repeatedLinks.indexOf(linkKey) === -1) {
                repeatedLinks.push(linkKey);
            }
            continue;
        }
        observedLinks.add(linkKey);

        if (parentMapping.has(cNode)) {
            continue;
        }

        relationships.push({ src: pNode, dest: cNode });
        parentMapping.set(cNode, pNode);
        allEntities.add(pNode);
        allEntities.add(cNode);

        if (!forwardGraph.has(pNode)) forwardGraph.set(pNode, []);
        forwardGraph.get(pNode).push(cNode);
    }

    let sortedEntities = [...allEntities];
    sortedEntities.sort();
    
    let structureList = [];
    let biDirectionalGraph = new Map();
    
    for (let idx = 0; idx < relationships.length; idx++) {
        let edge = relationships[idx];
        if (!biDirectionalGraph.has(edge.src)) biDirectionalGraph.set(edge.src, []);
        if (!biDirectionalGraph.has(edge.dest)) biDirectionalGraph.set(edge.dest, []);
        biDirectionalGraph.get(edge.src).push(edge.dest);
        biDirectionalGraph.get(edge.dest).push(edge.src);
    }

    const extractCluster = (initialNode) => {
        let clusterSet = new Set();
        let queue = [initialNode];
        let qIdx = 0;
        while (qIdx < queue.length) {
            let curr = queue[qIdx++];
            if (!clusterSet.has(curr)) {
                clusterSet.add(curr);
                let neighbors = biDirectionalGraph.get(curr);
                if (neighbors) {
                    for (let n = 0; n < neighbors.length; n++) {
                        if (!clusterSet.has(neighbors[n])) {
                            queue.push(neighbors[n]);
                        }
                    }
                }
            }
        }
        let arr = [...clusterSet];
        arr.sort();
        return arr;
    };

    let evaluatedEntities = new Set();
    
    for (let k = 0; k < sortedEntities.length; k++) {
        let currEntity = sortedEntities[k];
        if (evaluatedEntities.has(currEntity)) continue;

        let curCluster = extractCluster(currEntity);
        for (let idx = 0; idx < curCluster.length; idx++) {
            evaluatedEntities.add(curCluster[idx]);
        }

        let originNodes = [];
        for (let idx = 0; idx < curCluster.length; idx++) {
            if (!parentMapping.has(curCluster[idx])) {
                originNodes.push(curCluster[idx]);
            }
        }
        
        let cycleFound = false;
        let cVisited = new Set();
        let rStack = new Set();

        const findCycle = (nodeId) => {
            cVisited.add(nodeId);
            rStack.add(nodeId);
            let neighbors = forwardGraph.get(nodeId) || [];
            for (let j = 0; j < neighbors.length; j++) {
                let nxt = neighbors[j];
                if (rStack.has(nxt)) return true;
                if (!cVisited.has(nxt)) {
                    if (findCycle(nxt)) return true;
                }
            }
            rStack.delete(nodeId);
            return false;
        };

        if (originNodes.length === 0) {
            cycleFound = true;
            curCluster.sort();
            originNodes = [curCluster[0]];
        } else {
            for (let m = 0; m < originNodes.length; m++) {
                if (findCycle(originNodes[m])) {
                    cycleFound = true;
                    break;
                }
            }
        }

        if (cycleFound) {
            structureList.push({
                root: originNodes[0],
                tree: {},
                has_cycle: true
            });
        } else {
            const generateObjectTree = (id) => {
                let nodeObj = {};
                nodeObj[id] = {};
                let kids = forwardGraph.get(id);
                if (kids && kids.length > 0) {
                    kids.sort();
                    for (let z = 0; z < kids.length; z++) {
                        let innerTree = generateObjectTree(kids[z]);
                        nodeObj[id][kids[z]] = innerTree[kids[z]];
                    }
                }
                return nodeObj;
            };

            const computeHeight = (id) => {
                let kids = forwardGraph.get(id);
                if (!kids || kids.length === 0) return 1;
                let maxH = 0;
                for (let z = 0; z < kids.length; z++) {
                    let h = computeHeight(kids[z]);
                    if (h > maxH) maxH = h;
                }
                return 1 + maxH;
            };

            for (let z = 0; z < originNodes.length; z++) {
                let rt = originNodes[z];
                structureList.push({
                    root: rt,
                    tree: generateObjectTree(rt),
                    depth: computeHeight(rt)
                });
            }
        }
    }

    let c_trees = 0;
    let c_cycles = 0;
    for(let a=0; a<structureList.length; a++){
        if(structureList[a].has_cycle) c_cycles++;
        else c_trees++;
    }
    
    let maxSubH = -1;
    let biggestRoot = "";
    
    for (let b = 0; b < structureList.length; b++) {
        let st = structureList[b];
        if (st.has_cycle) continue;
        if (st.depth > maxSubH) {
            maxSubH = st.depth;
            biggestRoot = st.root;
        } else if (st.depth === maxSubH) {
            if (biggestRoot === "" || st.root < biggestRoot) {
                biggestRoot = st.root;
            }
        }
    }

    return {
        user_id: U_ID,
        email_id: EMAIL,
        college_roll_number: ROLL,
        hierarchies: structureList,
        invalid_entries: badData,
        duplicate_edges: repeatedLinks,
        summary: {
            total_trees: c_trees,
            total_cycles: c_cycles,
            largest_tree_root: biggestRoot
        }
    };
};

server.get('/bfhl', (request, response) => {
    return response.status(200).json({ operation_code: 1 });
});

server.post('/bfhl', (request, response) => {
    try {
        let payload = request.body;
        if (!payload.data || !Array.isArray(payload.data)) {
            return response.status(400).send({ is_success: false, message: "Invalid payload format. Array 'data' expected." });
        }
        let out = parseTreeAndDetectAnomalies(payload.data);
        return response.status(200).send(out);
    } catch (err) {
        console.error(err);
        return response.status(500).send({ is_success: false, message: "Server fault occurred." });
    }
});

server.listen(serverPort, () => {
    console.log("Listening for requests on port " + serverPort);
});
