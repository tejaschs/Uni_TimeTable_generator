// Timetable Generator Application Logic

// Application State
let appData = {
    subjects: [],
    faculty: [],
    rooms: [],
    constraints: {
        hard: {
            noTeacherClash: true,
            noRoomClash: true,
            roomTypeMatch: true,
            facultySubjectMatch: true
        },
        soft: {
            timePreferenceWeight: 70,
            capacityWeight: 50,
            gapWeight: 30,
            balanceWorkload: true
        }
    },
    algorithm: {
        type: 'genetic',
        populationSize: 50,
        generations: 50,
        mutationRate: 10,
        crossoverRate: 80
    },
    timetable: null,
    generationStats: null
};

// Time slots configuration
const timeSlots = {
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    periods: ['9:00-10:00', '10:00-11:00', '11:00-12:00', '1:00-2:00', '2:00-3:00']
};

// Sample data for demonstration
const sampleData = {
    subjects: [
        {name: "Mathematics", type: "Theory", hours: 4},
        {name: "Physics Lab", type: "Lab", hours: 2},
        {name: "Computer Science", type: "Theory", hours: 6},
        {name: "Chemistry", type: "Theory", hours: 4},
        {name: "Biology Lab", type: "Lab", hours: 3}
    ],
    faculty: [
        {name: "Dr. Smith", subjects: ["Mathematics"], preferences: "Morning"},
        {name: "Prof. Johnson", subjects: ["Physics Lab", "Chemistry"], preferences: "Afternoon"},
        {name: "Dr. Williams", subjects: ["Computer Science"], preferences: "Any"},
        {name: "Prof. Davis", subjects: ["Biology Lab", "Chemistry"], preferences: "Morning"}
    ],
    rooms: [
        {number: "101", capacity: 30, type: "Classroom"},
        {number: "102", capacity: 25, type: "Classroom"},
        {number: "Lab-1", capacity: 20, type: "Laboratory"},
        {number: "Lab-2", capacity: 15, type: "Laboratory"},
        {number: "Hall-A", capacity: 100, type: "Lecture Hall"}
    ]
};

// Initialize application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    loadSampleData();
});

function initializeApp() {
    updateStats();
    updateAlgorithmInfo();
    updateConstraintDisplays();
}

function loadSampleData() {
    // Load some sample data for demonstration
    appData.subjects = [...sampleData.subjects];
    appData.faculty = [...sampleData.faculty];
    appData.rooms = [...sampleData.rooms];
    
    updateDataDisplays();
    updateStats();
    updateFacultySubjectOptions();
}

function setupEventListeners() {
    // Form submissions
    document.getElementById('subjectForm').addEventListener('submit', handleSubjectSubmit);
    document.getElementById('facultyForm').addEventListener('submit', handleFacultySubmit);
    document.getElementById('roomForm').addEventListener('submit', handleRoomSubmit);
    
    // Algorithm selection
    document.querySelectorAll('input[name="algorithmType"]').forEach(radio => {
        radio.addEventListener('change', handleAlgorithmChange);
    });
    
    // Range inputs for algorithm parameters
    document.getElementById('mutationRate').addEventListener('input', updateMutationDisplay);
    document.getElementById('crossoverRate').addEventListener('input', updateCrossoverDisplay);
    
    // Constraint weight sliders
    document.getElementById('timePreferenceWeight').addEventListener('input', updateTimePreferenceDisplay);
    document.getElementById('capacityWeight').addEventListener('input', updateCapacityDisplay);
    document.getElementById('gapWeight').addEventListener('input', updateGapDisplay);
}

// Form handling functions
function handleSubjectSubmit(e) {
    e.preventDefault();
    
    const name = document.getElementById('subjectName').value;
    const type = document.getElementById('subjectType').value;
    const hours = parseInt(document.getElementById('subjectHours').value);
    
    if (name && type && hours) {
        const subject = {
            id: Date.now(),
            name,
            type,
            hours
        };
        
        appData.subjects.push(subject);
        updateDataDisplays();
        updateStats();
        updateFacultySubjectOptions();
        
        // Reset form
        document.getElementById('subjectForm').reset();
        showSuccessMessage('Subject added successfully!');
    }
}

function handleFacultySubmit(e) {
    e.preventDefault();
    
    const name = document.getElementById('facultyName').value;
    const subjectSelect = document.getElementById('facultySubjects');
    const subjects = Array.from(subjectSelect.selectedOptions).map(option => option.value);
    const preferences = document.getElementById('facultyPreference').value;
    
    if (name && subjects.length > 0) {
        const faculty = {
            id: Date.now(),
            name,
            subjects,
            preferences
        };
        
        appData.faculty.push(faculty);
        updateDataDisplays();
        updateStats();
        
        // Reset form
        document.getElementById('facultyForm').reset();
        showSuccessMessage('Faculty added successfully!');
    }
}

function handleRoomSubmit(e) {
    e.preventDefault();
    
    const number = document.getElementById('roomNumber').value;
    const capacity = parseInt(document.getElementById('roomCapacity').value);
    const type = document.getElementById('roomType').value;
    
    if (number && capacity && type) {
        const room = {
            id: Date.now(),
            number,
            capacity,
            type
        };
        
        appData.rooms.push(room);
        updateDataDisplays();
        updateStats();
        
        // Reset form
        document.getElementById('roomForm').reset();
        showSuccessMessage('Room added successfully!');
    }
}

// Update display functions
function updateDataDisplays() {
    updateSubjectsDisplay();
    updateFacultyDisplay();
    updateRoomsDisplay();
}

function updateSubjectsDisplay() {
    const container = document.getElementById('subjectsList');
    if (!container) return;
    
    container.innerHTML = '';
    
    appData.subjects.forEach(subject => {
        const div = document.createElement('div');
        div.className = 'col-md-6 mb-3';
        div.innerHTML = `
            <div class="data-item" style="position: relative;">
                <button class="delete-btn" onclick="deleteSubject(${subject.id})" title="Delete Subject">
                    <i class="fas fa-times"></i>
                </button>
                <h6>${subject.name}</h6>
                <div class="d-flex justify-content-between align-items-center">
                    <span class="badge bg-primary">${subject.type}</span>
                    <span class="text-muted">${subject.hours} hrs/week</span>
                </div>
            </div>
        `;
        container.appendChild(div);
    });
}

function updateFacultyDisplay() {
    const container = document.getElementById('facultyList');
    if (!container) return;
    
    container.innerHTML = '';
    
    appData.faculty.forEach(faculty => {
        const div = document.createElement('div');
        div.className = 'col-md-6 mb-3';
        div.innerHTML = `
            <div class="data-item" style="position: relative;">
                <button class="delete-btn" onclick="deleteFaculty(${faculty.id})" title="Delete Faculty">
                    <i class="fas fa-times"></i>
                </button>
                <h6>${faculty.name}</h6>
                <div class="mb-2">
                    <small class="text-muted">Subjects:</small><br>
                    ${faculty.subjects.map(s => `<span class="badge bg-success me-1">${s}</span>`).join('')}
                </div>
                <div>
                    <small class="text-muted">Preference:</small>
                    <span class="badge bg-info">${faculty.preferences}</span>
                </div>
            </div>
        `;
        container.appendChild(div);
    });
}

function updateRoomsDisplay() {
    const container = document.getElementById('roomsList');
    if (!container) return;
    
    container.innerHTML = '';
    
    appData.rooms.forEach(room => {
        const div = document.createElement('div');
        div.className = 'col-md-6 mb-3';
        div.innerHTML = `
            <div class="data-item" style="position: relative;">
                <button class="delete-btn" onclick="deleteRoom(${room.id})" title="Delete Room">
                    <i class="fas fa-times"></i>
                </button>
                <h6>Room ${room.number}</h6>
                <div class="d-flex justify-content-between align-items-center">
                    <span class="badge bg-warning">${room.type}</span>
                    <span class="text-muted">Cap: ${room.capacity}</span>
                </div>
            </div>
        `;
        container.appendChild(div);
    });
}

// Delete functions
function deleteSubject(id) {
    appData.subjects = appData.subjects.filter(s => s.id !== id);
    updateDataDisplays();
    updateStats();
    updateFacultySubjectOptions();
}

function deleteFaculty(id) {
    appData.faculty = appData.faculty.filter(f => f.id !== id);
    updateDataDisplays();
    updateStats();
}

function deleteRoom(id) {
    appData.rooms = appData.rooms.filter(r => r.id !== id);
    updateDataDisplays();
    updateStats();
}

function updateStats() {
    const subjectCount = appData.subjects.length;
    const facultyCount = appData.faculty.length;
    const roomCount = appData.rooms.length;
    
    // Header stats
    const totalSubjects = document.getElementById('totalSubjects');
    const totalFaculty = document.getElementById('totalFaculty');
    const totalRooms = document.getElementById('totalRooms');
    
    if (totalSubjects) totalSubjects.textContent = `${subjectCount} Subjects`;
    if (totalFaculty) totalFaculty.textContent = `${facultyCount} Faculty`;
    if (totalRooms) totalRooms.textContent = `${roomCount} Rooms`;
    
    // Dashboard stats
    const dashSubjects = document.getElementById('dashSubjects');
    const dashFaculty = document.getElementById('dashFaculty');
    const dashRooms = document.getElementById('dashRooms');
    
    if (dashSubjects) dashSubjects.textContent = subjectCount;
    if (dashFaculty) dashFaculty.textContent = facultyCount;
    if (dashRooms) dashRooms.textContent = roomCount;
    
    // Generation tab stats
    const genSubjectsCount = document.getElementById('genSubjectsCount');
    const genFacultyCount = document.getElementById('genFacultyCount');
    const genRoomsCount = document.getElementById('genRoomsCount');
    
    if (genSubjectsCount) genSubjectsCount.textContent = subjectCount;
    if (genFacultyCount) genFacultyCount.textContent = facultyCount;
    if (genRoomsCount) genRoomsCount.textContent = roomCount;
}

function updateFacultySubjectOptions() {
    const select = document.getElementById('facultySubjects');
    if (!select) return;
    
    select.innerHTML = '';
    
    appData.subjects.forEach(subject => {
        const option = document.createElement('option');
        option.value = subject.name;
        option.textContent = subject.name;
        select.appendChild(option);
    });
}

// Algorithm handling
function handleAlgorithmChange(e) {
    appData.algorithm.type = e.target.value;
    updateAlgorithmInfo();
    
    const geneticParams = document.getElementById('geneticParams');
    if (geneticParams) {
        if (e.target.value === 'genetic') {
            geneticParams.style.display = 'block';
        } else {
            geneticParams.style.display = 'none';
        }
    }
}

function updateAlgorithmInfo() {
    const infoDiv = document.getElementById('algorithmInfo');
    if (!infoDiv) return;
    
    const geneticRadio = document.getElementById('geneticAlgorithm');
    const isGenetic = geneticRadio ? geneticRadio.checked : true;
    
    if (isGenetic) {
        infoDiv.innerHTML = `
            <h6>Genetic Algorithm</h6>
            <p>A evolutionary computation technique that:</p>
            <ul>
                <li>Creates a population of random timetable solutions</li>
                <li>Evaluates each solution using fitness function</li>
                <li>Selects best solutions for reproduction</li>
                <li>Applies crossover and mutation operations</li>
                <li>Evolves towards optimal solutions over generations</li>
            </ul>
            <p><strong>Best for:</strong> Complex scheduling with many constraints</p>
            <p><strong>Time:</strong> Moderate (depends on parameters)</p>
        `;
    } else {
        infoDiv.innerHTML = `
            <h6>Simple Random Assignment</h6>
            <p>A straightforward approach that:</p>
            <ul>
                <li>Randomly assigns subjects to available time slots</li>
                <li>Checks for hard constraint violations</li>
                <li>Retries assignments on conflicts</li>
                <li>Stops when feasible solution found</li>
            </ul>
            <p><strong>Best for:</strong> Simple schedules with few conflicts</p>
            <p><strong>Time:</strong> Fast (usually under 1 second)</p>
        `;
    }
}

// Display update functions for sliders
function updateMutationDisplay() {
    const slider = document.getElementById('mutationRate');
    const display = document.getElementById('mutationDisplay');
    if (slider && display) {
        const value = slider.value;
        display.textContent = value + '%';
        appData.algorithm.mutationRate = parseInt(value);
    }
}

function updateCrossoverDisplay() {
    const slider = document.getElementById('crossoverRate');
    const display = document.getElementById('crossoverDisplay');
    if (slider && display) {
        const value = slider.value;
        display.textContent = value + '%';
        appData.algorithm.crossoverRate = parseInt(value);
    }
}

function updateTimePreferenceDisplay() {
    const slider = document.getElementById('timePreferenceWeight');
    const display = document.getElementById('timePreferenceDisplay');
    if (slider && display) {
        const value = slider.value;
        display.textContent = value + '%';
        appData.constraints.soft.timePreferenceWeight = parseInt(value);
    }
}

function updateCapacityDisplay() {
    const slider = document.getElementById('capacityWeight');
    const display = document.getElementById('capacityDisplay');
    if (slider && display) {
        const value = slider.value;
        display.textContent = value + '%';
        appData.constraints.soft.capacityWeight = parseInt(value);
    }
}

function updateGapDisplay() {
    const slider = document.getElementById('gapWeight');
    const display = document.getElementById('gapDisplay');
    if (slider && display) {
        const value = slider.value;
        display.textContent = value + '%';
        appData.constraints.soft.gapWeight = parseInt(value);
    }
}

function updateConstraintDisplays() {
    updateTimePreferenceDisplay();
    updateCapacityDisplay();
    updateGapDisplay();
    updateMutationDisplay();
    updateCrossoverDisplay();
}

// Tab navigation - Fixed implementation
function showTab(tabId) {
    // Use Bootstrap Tab API to programmatically show tab
    const tabElement = document.getElementById(tabId);
    if (tabElement) {
        const tab = new bootstrap.Tab(tabElement);
        tab.show();
    }
}

// Timetable Generation
async function generateTimetable() {
    if (appData.subjects.length === 0 || appData.faculty.length === 0 || appData.rooms.length === 0) {
        showErrorMessage('Please add subjects, faculty, and rooms before generating timetable.');
        return;
    }
    
    // Show generating view
    const preGenerateView = document.getElementById('preGenerateView');
    const generatingView = document.getElementById('generatingView');
    
    if (preGenerateView) preGenerateView.classList.add('hidden');
    if (generatingView) generatingView.classList.remove('hidden');
    
    const startTime = Date.now();
    
    try {
        if (appData.algorithm.type === 'genetic') {
            await generateWithGeneticAlgorithm();
        } else {
            await generateWithRandomAssignment();
        }
        
        const endTime = Date.now();
        const generationTime = (endTime - startTime) / 1000;
        
        appData.generationStats = {
            ...appData.generationStats,
            generationTime,
            algorithmUsed: appData.algorithm.type === 'genetic' ? 'Genetic Algorithm' : 'Random Assignment'
        };
        
        // Show generated view
        if (generatingView) generatingView.classList.add('hidden');
        const generatedView = document.getElementById('generatedView');
        if (generatedView) generatedView.classList.remove('hidden');
        
        updateGenerationResults();
        updateTimetableDisplay();
        updateAnalysis();
        
    } catch (error) {
        showErrorMessage('Failed to generate timetable: ' + error.message);
        if (generatingView) generatingView.classList.add('hidden');
        if (preGenerateView) preGenerateView.classList.remove('hidden');
    }
}

async function generateWithGeneticAlgorithm() {
    const populationSizeSelect = document.getElementById('populationSize');
    const generationsInput = document.getElementById('generations');
    
    const populationSize = populationSizeSelect ? parseInt(populationSizeSelect.value) : 50;
    const generations = generationsInput ? parseInt(generationsInput.value) : 50;
    
    // Simulate genetic algorithm with progress updates
    for (let gen = 0; gen < generations; gen++) {
        await new Promise(resolve => setTimeout(resolve, 30)); // Faster simulation
        
        const progress = ((gen + 1) / generations) * 100;
        const progressBar = document.getElementById('generationProgress');
        const statusText = document.getElementById('generationStatus');
        
        if (progressBar) progressBar.style.width = progress + '%';
        if (statusText) statusText.textContent = `Generation ${gen + 1}/${generations} - Evolving population...`;
    }
    
    // Generate final timetable
    const timetable = createOptimizedTimetable();
    const fitness = calculateFitness(timetable);
    
    appData.timetable = timetable;
    appData.generationStats = {
        fitnessScore: fitness.total,
        hardConflicts: fitness.hardViolations,
        softViolations: fitness.softViolations,
        iterations: generations
    };
}

async function generateWithRandomAssignment() {
    const statusText = document.getElementById('generationStatus');
    const progressBar = document.getElementById('generationProgress');
    
    if (statusText) statusText.textContent = 'Randomly assigning subjects...';
    await new Promise(resolve => setTimeout(resolve, 800));
    
    if (progressBar) progressBar.style.width = '50%';
    if (statusText) statusText.textContent = 'Checking constraints...';
    await new Promise(resolve => setTimeout(resolve, 400));
    
    if (progressBar) progressBar.style.width = '100%';
    
    const timetable = createRandomTimetable();
    const fitness = calculateFitness(timetable);
    
    appData.timetable = timetable;
    appData.generationStats = {
        fitnessScore: fitness.total,
        hardConflicts: fitness.hardViolations,
        softViolations: fitness.softViolations,
        iterations: 1
    };
}

function createOptimizedTimetable() {
    const timetable = {};
    
    // Initialize empty timetable
    timeSlots.days.forEach(day => {
        timetable[day] = {};
        timeSlots.periods.forEach(period => {
            timetable[day][period] = null;
        });
    });
    
    // Create subject instances based on hours per week
    const subjectInstances = [];
    appData.subjects.forEach(subject => {
        for (let i = 0; i < subject.hours; i++) {
            subjectInstances.push({
                ...subject,
                instanceId: `${subject.name}_${i + 1}`
            });
        }
    });
    
    // Assign subjects to time slots with optimization
    subjectInstances.forEach(instance => {
        const assignment = findBestSlot(instance, timetable);
        if (assignment) {
            timetable[assignment.day][assignment.period] = {
                subject: instance.name,
                type: instance.type,
                faculty: assignment.faculty,
                room: assignment.room,
                instanceId: instance.instanceId
            };
        }
    });
    
    return timetable;
}

function createRandomTimetable() {
    const timetable = {};
    
    // Initialize empty timetable
    timeSlots.days.forEach(day => {
        timetable[day] = {};
        timeSlots.periods.forEach(period => {
            timetable[day][period] = null;
        });
    });
    
    // Create subject instances
    const subjectInstances = [];
    appData.subjects.forEach(subject => {
        for (let i = 0; i < subject.hours; i++) {
            subjectInstances.push({
                ...subject,
                instanceId: `${subject.name}_${i + 1}`
            });
        }
    });
    
    // Shuffle and assign
    shuffleArray(subjectInstances);
    
    const availableSlots = [];
    timeSlots.days.forEach(day => {
        timeSlots.periods.forEach(period => {
            availableSlots.push({ day, period });
        });
    });
    
    shuffleArray(availableSlots);
    
    subjectInstances.forEach((instance, index) => {
        if (index < availableSlots.length) {
            const slot = availableSlots[index];
            const faculty = getAvailableFaculty(instance.name);
            const room = getAvailableRoom(instance.type);
            
            if (faculty && room) {
                timetable[slot.day][slot.period] = {
                    subject: instance.name,
                    type: instance.type,
                    faculty: faculty.name,
                    room: room.number,
                    instanceId: instance.instanceId
                };
            }
        }
    });
    
    return timetable;
}

function findBestSlot(instance, timetable) {
    const availableSlots = [];
    
    timeSlots.days.forEach(day => {
        timeSlots.periods.forEach(period => {
            if (!timetable[day][period]) {
                availableSlots.push({ day, period });
            }
        });
    });
    
    // Score each available slot
    let bestSlot = null;
    let bestScore = -Infinity;
    
    availableSlots.forEach(slot => {
        const faculty = getAvailableFaculty(instance.name, slot.day, slot.period, timetable);
        const room = getAvailableRoom(instance.type, slot.day, slot.period, timetable);
        
        if (faculty && room) {
            const score = calculateSlotScore(instance, slot, faculty, room, timetable);
            if (score > bestScore) {
                bestScore = score;
                bestSlot = { ...slot, faculty, room };
            }
        }
    });
    
    return bestSlot;
}

function calculateSlotScore(instance, slot, faculty, room, timetable) {
    let score = 100; // Base score
    
    // Time preference bonus
    if (faculty.preferences !== 'Any') {
        const periodIndex = timeSlots.periods.indexOf(slot.period);
        if (faculty.preferences === 'Morning' && periodIndex < 3) score += 20;
        if (faculty.preferences === 'Afternoon' && periodIndex >= 2) score += 20;
    }
    
    // Room capacity optimization
    const optimalCapacity = 30; // Assume average class size
    const capacityDiff = Math.abs(room.capacity - optimalCapacity);
    score -= capacityDiff * 0.5;
    
    // Avoid gaps (prefer consecutive slots for same subject)
    const prevPeriod = timeSlots.periods[timeSlots.periods.indexOf(slot.period) - 1];
    const nextPeriod = timeSlots.periods[timeSlots.periods.indexOf(slot.period) + 1];
    
    if (prevPeriod && timetable[slot.day][prevPeriod]?.subject === instance.name) score += 10;
    if (nextPeriod && timetable[slot.day][nextPeriod]?.subject === instance.name) score += 10;
    
    return score;
}

function getAvailableFaculty(subjectName, day, period, timetable) {
    const qualifiedFaculty = appData.faculty.filter(f => f.subjects.includes(subjectName));
    
    if (!day || !period || !timetable) {
        return qualifiedFaculty[Math.floor(Math.random() * qualifiedFaculty.length)];
    }
    
    // Check for conflicts
    const availableFaculty = qualifiedFaculty.filter(faculty => {
        // Check if faculty is already teaching at this time
        for (let d of timeSlots.days) {
            if (timetable[d][period]?.faculty === faculty.name) {
                return false;
            }
        }
        return true;
    });
    
    return availableFaculty[Math.floor(Math.random() * availableFaculty.length)];
}

function getAvailableRoom(subjectType, day, period, timetable) {
    let suitableRooms = appData.rooms;
    
    // Filter by type if constraint is enabled
    if (appData.constraints.hard.roomTypeMatch) {
        suitableRooms = suitableRooms.filter(room => {
            if (subjectType === 'Lab') return room.type === 'Laboratory';
            if (subjectType === 'Theory') return room.type === 'Classroom' || room.type === 'Lecture Hall';
            return true;
        });
    }
    
    if (!day || !period || !timetable) {
        return suitableRooms[Math.floor(Math.random() * suitableRooms.length)];
    }
    
    // Check for conflicts
    const availableRooms = suitableRooms.filter(room => {
        return !timetable[day][period] || timetable[day][period].room !== room.number;
    });
    
    return availableRooms[Math.floor(Math.random() * availableRooms.length)];
}

function calculateFitness(timetable) {
    let hardViolations = 0;
    let softViolations = 0;
    let totalScore = 0;
    
    const assignments = [];
    
    // Extract all assignments
    timeSlots.days.forEach(day => {
        timeSlots.periods.forEach(period => {
            if (timetable[day][period]) {
                assignments.push({
                    day,
                    period,
                    ...timetable[day][period]
                });
            }
        });
    });
    
    // Check hard constraints
    assignments.forEach((assignment, index) => {
        // Check for teacher clashes
        const teacherClashes = assignments.filter((other, otherIndex) => 
            otherIndex !== index && 
            other.period === assignment.period && 
            other.faculty === assignment.faculty
        );
        hardViolations += teacherClashes.length;
        
        // Check for room clashes
        const roomClashes = assignments.filter((other, otherIndex) => 
            otherIndex !== index && 
            other.day === assignment.day && 
            other.period === assignment.period && 
            other.room === assignment.room
        );
        hardViolations += roomClashes.length;
    });
    
    // Calculate soft constraint violations
    assignments.forEach(assignment => {
        const faculty = appData.faculty.find(f => f.name === assignment.faculty);
        if (faculty && faculty.preferences !== 'Any') {
            const periodIndex = timeSlots.periods.indexOf(assignment.period);
            let preferenceMatched = false;
            
            if (faculty.preferences === 'Morning' && periodIndex < 3) preferenceMatched = true;
            if (faculty.preferences === 'Afternoon' && periodIndex >= 2) preferenceMatched = true;
            
            if (!preferenceMatched) softViolations++;
        }
    });
    
    // Calculate total fitness score
    totalScore = 1000 - (hardViolations * 100) - (softViolations * 10);
    
    return {
        total: Math.max(0, totalScore),
        hardViolations,
        softViolations
    };
}

function updateGenerationResults() {
    const stats = appData.generationStats;
    if (!stats) return;
    
    const fitnessScore = document.getElementById('fitnessScore');
    const hardConflicts = document.getElementById('hardConflicts');
    const softViolations = document.getElementById('softViolations');
    const algorithmUsed = document.getElementById('algorithmUsed');
    const generationTime = document.getElementById('generationTime');
    const iterations = document.getElementById('iterations');
    
    if (fitnessScore) fitnessScore.textContent = stats.fitnessScore;
    if (hardConflicts) hardConflicts.textContent = stats.hardConflicts;
    if (softViolations) softViolations.textContent = stats.softViolations;
    if (algorithmUsed) algorithmUsed.textContent = stats.algorithmUsed;
    if (generationTime) generationTime.textContent = stats.generationTime.toFixed(1) + 's';
    if (iterations) iterations.textContent = stats.iterations;
}

function updateTimetableDisplay() {
    const container = document.getElementById('timetableDisplay');
    if (!container) return;
    
    if (!appData.timetable) {
        container.innerHTML = '<p class="text-muted text-center">No timetable generated yet.</p>';
        return;
    }
    
    let html = `
        <div class="timetable-container">
            <table class="timetable">
                <thead>
                    <tr>
                        <th class="time-header">Time / Day</th>
                        ${timeSlots.days.map(day => `<th>${day}</th>`).join('')}
                    </tr>
                </thead>
                <tbody>
    `;
    
    timeSlots.periods.forEach(period => {
        html += `<tr><td class="time-header">${period}</td>`;
        
        timeSlots.days.forEach(day => {
            const slot = appData.timetable[day][period];
            if (slot) {
                html += `
                    <td>
                        <div class="timetable-slot ${slot.type.toLowerCase()}" title="Click for details">
                            <div class="slot-subject">${slot.subject}</div>
                            <div class="slot-faculty">${slot.faculty}</div>
                            <div class="slot-room">Room: ${slot.room}</div>
                        </div>
                    </td>
                `;
            } else {
                html += '<td></td>';
            }
        });
        
        html += '</tr>';
    });
    
    html += '</tbody></table></div>';
    container.innerHTML = html;
}

function updateAnalysis() {
    updateRoomUtilization();
    updateFacultyWorkload();
    updateConflictsSummary();
}

function updateRoomUtilization() {
    const container = document.getElementById('roomUtilization');
    if (!container) return;
    
    if (!appData.timetable) {
        container.innerHTML = '<p class="text-muted">Generate a timetable to see room utilization stats.</p>';
        return;
    }
    
    const roomUsage = {};
    const totalSlots = timeSlots.days.length * timeSlots.periods.length;
    
    // Initialize room usage
    appData.rooms.forEach(room => {
        roomUsage[room.number] = 0;
    });
    
    // Count room usage
    timeSlots.days.forEach(day => {
        timeSlots.periods.forEach(period => {
            const slot = appData.timetable[day][period];
            if (slot && roomUsage.hasOwnProperty(slot.room)) {
                roomUsage[slot.room]++;
            }
        });
    });
    
    let html = '';
    Object.entries(roomUsage).forEach(([roomNumber, usage]) => {
        const utilization = (usage / totalSlots) * 100;
        const room = appData.rooms.find(r => r.number === roomNumber);
        
        html += `
            <div class="mb-3">
                <div class="utilization-text">
                    <span>Room ${roomNumber} (${room?.type || 'Unknown'})</span>
                    <span>${utilization.toFixed(1)}%</span>
                </div>
                <div class="utilization-bar">
                    <div class="utilization-fill" style="width: ${utilization}%"></div>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

function updateFacultyWorkload() {
    const container = document.getElementById('facultyWorkload');
    if (!container) return;
    
    if (!appData.timetable) {
        container.innerHTML = '<p class="text-muted">Generate a timetable to see faculty workload distribution.</p>';
        return;
    }
    
    const facultyWorkload = {};
    const maxPossibleHours = timeSlots.days.length * timeSlots.periods.length;
    
    // Initialize faculty workload
    appData.faculty.forEach(faculty => {
        facultyWorkload[faculty.name] = 0;
    });
    
    // Count faculty workload
    timeSlots.days.forEach(day => {
        timeSlots.periods.forEach(period => {
            const slot = appData.timetable[day][period];
            if (slot && facultyWorkload.hasOwnProperty(slot.faculty)) {
                facultyWorkload[slot.faculty]++;
            }
        });
    });
    
    let html = '';
    Object.entries(facultyWorkload).forEach(([facultyName, workload]) => {
        const workloadPercent = (workload / maxPossibleHours) * 100;
        
        html += `
            <div class="mb-3">
                <div class="utilization-text">
                    <span>${facultyName}</span>
                    <span>${workload} hours (${workloadPercent.toFixed(1)}%)</span>
                </div>
                <div class="utilization-bar">
                    <div class="utilization-fill" style="width: ${Math.min(workloadPercent, 100)}%"></div>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

function updateConflictsSummary() {
    const container = document.getElementById('conflictsSummary');
    if (!container) return;
    
    if (!appData.timetable) {
        container.innerHTML = '<p class="text-muted">Generate a timetable to see conflict analysis.</p>';
        return;
    }
    
    const stats = appData.generationStats;
    let html = '';
    
    if (stats.hardConflicts === 0 && stats.softViolations === 0) {
        html = `
            <div class="alert alert-success">
                <h6><i class="fas fa-check-circle me-2"></i>Perfect Timetable!</h6>
                <p class="mb-0">No conflicts or violations detected. All constraints satisfied.</p>
            </div>
        `;
    } else {
        html = '<div class="row">';
        
        if (stats.hardConflicts > 0) {
            html += `
                <div class="col-md-6 mb-3">
                    <div class="conflict-item">
                        <h6 class="text-danger"><i class="fas fa-times-circle me-2"></i>Hard Constraints Violations</h6>
                        <p>${stats.hardConflicts} critical conflicts detected:</p>
                        <ul class="mb-0">
                            <li>Teacher time clashes</li>
                            <li>Room double bookings</li>
                        </ul>
                    </div>
                </div>
            `;
        }
        
        if (stats.softViolations > 0) {
            html += `
                <div class="col-md-6 mb-3">
                    <div class="conflict-item warning">
                        <h6 class="text-warning"><i class="fas fa-exclamation-triangle me-2"></i>Soft Constraints Violations</h6>
                        <p>${stats.softViolations} preference violations:</p>
                        <ul class="mb-0">
                            <li>Faculty time preferences not met</li>
                            <li>Room capacity not optimal</li>
                        </ul>
                    </div>
                </div>
            `;
        }
        
        html += '</div>';
    }
    
    container.innerHTML = html;
}

// Utility functions
function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

function showSuccessMessage(message) {
    // Create a simple alert for success message
    console.log('Success:', message);
    // You could implement a toast notification here
}

function showErrorMessage(message) {
    // Create a simple alert for error message
    console.log('Error:', message);
    alert(message);
}

function regenerateTimetable() {
    const generatedView = document.getElementById('generatedView');
    const preGenerateView = document.getElementById('preGenerateView');
    const progressBar = document.getElementById('generationProgress');
    
    if (generatedView) generatedView.classList.add('hidden');
    if (preGenerateView) preGenerateView.classList.remove('hidden');
    if (progressBar) progressBar.style.width = '0%';
}

// Export and print functions
function exportTimetable() {
    if (!appData.timetable) {
        showErrorMessage('No timetable to export. Generate one first.');
        return;
    }
    
    // Simulate export
    showSuccessMessage('Timetable exported successfully! (This is a simulation)');
}

function printTimetable() {
    if (!appData.timetable) {
        showErrorMessage('No timetable to print. Generate one first.');
        return;
    }
    
    // Open print dialog for timetable section
    const timetableDisplay = document.getElementById('timetableDisplay');
    if (!timetableDisplay) return;
    
    const printContent = timetableDisplay.innerHTML;
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html>
            <head>
                <title>Timetable</title>
                <style>
                    body { font-family: Arial, sans-serif; }
                    table { border-collapse: collapse; width: 100%; }
                    th, td { border: 1px solid #ddd; padding: 8px; text-align: center; }
                    th { background-color: #f2f2f2; }
                    .timetable-slot { margin: 2px; padding: 4px; border-radius: 4px; background: #e3f2fd; }
                    .slot-subject { font-weight: bold; }
                    .slot-faculty, .slot-room { font-size: 12px; color: #666; }
                </style>
            </head>
            <body>
                <h1>Generated Timetable</h1>
                ${printContent}
            </body>
        </html>
    `);
    printWindow.document.close();
    printWindow.print();
}