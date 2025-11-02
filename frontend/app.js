// Configuration
const API_BASE_URL = 'http://localhost:3000/api';
// This is the root URL of your backend, used for serving files
const BACKEND_BASE_URL = 'http://localhost:3000';

// State Management
let currentUser = null;
let currentProfile = null;
let authToken = null;
let allClients = []; // NEW: Cache clients for job forms

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    setupEventListeners();
});

// Setup Event Listeners
function setupEventListeners() {
    // Auth Forms
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    document.getElementById('registerForm').addEventListener('submit', handleRegister);
    document.getElementById('authToggleLink').addEventListener('click', toggleAuthForm);
    document.getElementById('registerRole').addEventListener('change', toggleDomainField);

    // Nav Links
    document.getElementById('nav-dashboard').addEventListener('click', (e) => { e.preventDefault(); showPage('dashboardPage'); loadDashboard(); });
    document.getElementById('nav-jobs').addEventListener('click', (e) => { e.preventDefault(); showPage('jobsPage'); loadJobsPage(); });
    document.getElementById('nav-clients').addEventListener('click', (e) => { e.preventDefault(); showPage('clientsPage'); loadClientsPage(); });
    document.getElementById('nav-profile').addEventListener('click', (e) => { e.preventDefault(); showPage('profilePage'); loadProfilePage(); });
    document.getElementById('contactApplicantForm').addEventListener('submit', handleContactApplicant);
    
    // FIX: Updated back button to be more dynamic
    document.getElementById('backToJobsBtn').addEventListener('click', (e) => { e.preventDefault(); 
        // Go back to jobs page if recruiter, profile page if applicant
        if (currentUser.role === 'recruiter') {
            showPage('jobsPage');
        } else {
            showPage('profilePage');
        }
    });

    // Modal Forms
    document.getElementById('createClientForm').addEventListener('submit', handleCreateClient);
    document.getElementById('createJobForm').addEventListener('submit', handleCreateJob);
    document.getElementById('updateJobForm').addEventListener('submit', handleUpdateJob); // NEW: Update Job
    document.getElementById('applyJobForm').addEventListener('submit', handleApplyJob);
    
    // Profile Forms
    document.getElementById('editProfileBtn').addEventListener('click', () => toggleProfileView(true)); // NEW
    document.getElementById('cancelEditProfileBtn').addEventListener('click', () => toggleProfileView(false)); // NEW
    document.getElementById('profileForm').addEventListener('submit', handleProfileUpdate);
    document.getElementById('resumeForm').addEventListener('submit', handleResumeUpload);
}

// Check Authentication
function checkAuth() {
    authToken = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    
    if (authToken && user) {
        currentUser = JSON.parse(user);
        loadApp(); // Load the full app instead of just the dashboard
    } else {
        showAuth();
    }
}

// =================================================================
// AUTH & CORE APP LOGIC
// =================================================================

async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            authToken = data.token;
            currentUser = data.user;
            localStorage.setItem('token', authToken);
            localStorage.setItem('user', JSON.stringify(currentUser));
            showAlert('Login successful!', 'success');
            loadApp();
        } else {
            showAlert(data.message || 'Login failed', 'error');
        }
    } catch (error) {
        showAlert('Network error. Please try again.', 'error');
        console.error(error);
    }
}

async function handleRegister(e) {
    e.preventDefault();
    
    const full_name = document.getElementById('registerName').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const role = document.getElementById('registerRole').value;
    const domain = document.getElementById('registerDomain').value;
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password, role, full_name, domain })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showAlert('Registration successful! Please login.', 'success');
            document.getElementById('authToggleLink').click();
            document.getElementById('loginEmail').value = email;
        } else {
            showAlert(data.message || 'Registration failed', 'error');
        }
    } catch (error) {
        showAlert('Network error. Please try again.', 'error');
        console.error(error);
    }
}

// Load the full application after login
async function loadApp() {
    showApp();
    document.getElementById('mainLoading').classList.add('show');
    
    try {
        // Fetch user profile
        const profileResponse = await fetch(`${API_BASE_URL}/profile`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        if (!profileResponse.ok) throw new Error('Failed to fetch profile');
        
        const profileData = await profileResponse.json();
        
        // FIX: Check if the profile data is nested under a 'profile' key or at the root
        currentProfile = profileData.profile || profileData; 
        
        // FIX: Only update currentUser.full_name if it's present in the profile
        // Otherwise, keep the one from login
        if (currentProfile.full_name) {
            currentUser.full_name = currentProfile.full_name;
        }
        
        document.getElementById('userWelcome').textContent = `Welcome, ${currentUser.full_name}`;
        
        setupRoleUI(currentUser.role);
        
        await loadDashboard();
        
    } catch (error) {
        console.error('Error loading app:', error);
        showAlert('Failed to load user data. Please try again.', 'error');
        logout();
    } finally {
        document.getElementById('mainLoading').classList.remove('show');
    }
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    authToken = null;
    currentUser = null;
    currentProfile = null;
    allClients = [];
    showAuth();
    showAlert('Logged out successfully', 'success');
}

// =================================================================
// PAGE NAVIGATION & UI SETUP
// =================================================================

function toggleAuthForm(e) {
    e.preventDefault();
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const authSubtitle = document.getElementById('authSubtitle');
    const authToggleText = document.getElementById('authToggleText');
    const authToggleLink = document.getElementById('authToggleLink');
    
    if (loginForm.classList.contains('hidden')) {
        loginForm.classList.remove('hidden');
        registerForm.classList.add('hidden');
        authSubtitle.textContent = 'Sign in to your account';
        authToggleText.textContent = "Don't have an account?";
        authToggleLink.textContent = 'Sign Up';
    } else {
        loginForm.classList.add('hidden');
        registerForm.classList.remove('hidden');
        authSubtitle.textContent = 'Create a new account';
        authToggleText.textContent = 'Already have an account?';
        authToggleLink.textContent = 'Sign In';
    }
}

function toggleDomainField() {
    const role = document.getElementById('registerRole').value;
    const domainField = document.getElementById('domainField');
    domainField.style.display = role === 'applicant' ? 'block' : 'none';
}

function showAuth() {
    document.getElementById('authPage').classList.add('active');
    document.getElementById('appPage').classList.remove('active');
}

function showApp() {
    document.getElementById('authPage').classList.remove('active');
    document.getElementById('appPage').classList.add('active');
}

function showPage(pageId) {
    document.querySelectorAll('.page-content').forEach(page => {
        page.classList.remove('active');
    });
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    
    document.getElementById(pageId).classList.add('active');
    
    const navLink = document.getElementById(`nav-${pageId.replace('Page', '')}`);
    if (navLink) {
        navLink.classList.add('active');
    }
}

function setupRoleUI(role) {
    if (role === 'applicant') {
        document.getElementById('nav-jobs').classList.add('hidden');
        document.getElementById('nav-clients').classList.add('hidden');
        document.getElementById('applicantDashboard').classList.remove('hidden');
        document.getElementById('recruiterDashboard').classList.add('hidden');
        document.getElementById('profileDomainField').classList.remove('hidden');
        document.getElementById('resumeCardContainer').classList.remove('hidden');
        document.getElementById('profileDisplayDomainContainer').classList.remove('hidden');
        document.getElementById('profileDisplayResumeContainer').classList.remove('hidden');
    } else { // Recruiter
        document.getElementById('nav-jobs').classList.remove('hidden');
        document.getElementById('nav-clients').classList.remove('hidden');
        document.getElementById('applicantDashboard').classList.add('hidden');
        document.getElementById('recruiterDashboard').classList.remove('hidden');
        document.getElementById('profileDomainField').classList.add('hidden');
        document.getElementById('resumeCardContainer').classList.add('hidden');
        document.getElementById('profileDisplayDomainContainer').classList.add('hidden');
        document.getElementById('profileDisplayResumeContainer').classList.add('hidden');
    }
}

// NEW: Toggle between profile display and edit form
function toggleProfileView(isEditing) {
    if (isEditing) {
        document.getElementById('profileDisplayView').classList.add('hidden');
        document.getElementById('profileEditView').classList.remove('hidden');
        document.getElementById('editProfileBtn').classList.add('hidden');
    } else {
        document.getElementById('profileDisplayView').classList.remove('hidden');
        document.getElementById('profileEditView').classList.add('hidden');
        document.getElementById('editProfileBtn').classList.remove('hidden');
    }
}

// =================================================================
// PAGE LOADERS
// =================================================================

async function loadDashboard() {
    document.getElementById('mainLoading').classList.add('show');
    try {
        if (currentUser.role === 'applicant') {
            await loadApplicantDashboard();
        } else {
            await loadRecruiterDashboard();
        }
    } catch (error) {
        console.error('Error loading dashboard:', error);
        showAlert('Failed to load dashboard data', 'error');
    } finally {
        document.getElementById('mainLoading').classList.remove('show');
    }
}

async function loadApplicantDashboard() {
    const [jobsResponse, appsResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/jobs/search`, { headers: { 'Authorization': `Bearer ${authToken}` } }),
        fetch(`${API_BASE_URL}/applications/my-applications`, { headers: { 'Authorization': `Bearer ${authToken}` } })
    ]);
    
    const jobsData = await jobsResponse.json();
    const appsData = await appsResponse.json();
    
    displayJobsForApplicant(jobsData.jobs || []);
    displayMyApplications(appsData.applications || []);
    
    updateStats(document.getElementById('applicantStatsContainer'), [
        { label: 'Available Jobs', value: (jobsData.jobs || []).length },
        { label: 'My Applications', value: (appsData.applications || []).length },
    ]);
}

async function loadRecruiterDashboard() {
    const [clientsResponse, jobsResponse, appsResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/clients`, { headers: { 'Authorization': `Bearer ${authToken}` } }),
        fetch(`${API_BASE_URL}/jobs`, { headers: { 'Authorization': `Bearer ${authToken}` } }),
        fetch(`${API_BASE_URL}/applications/recruiter`, { headers: { 'Authorization': `Bearer ${authToken}` } })
    ]);
    
    const clientsData = await clientsResponse.json();
    const jobsData = await jobsResponse.json();
    const appsData = await appsResponse.json();
    
    allClients = clientsData.clients || []; // Cache clients
    
    updateStats(document.getElementById('recruiterStatsContainer'), [
        { label: 'Total Clients', value: (allClients.length) },
        { label: 'Active Jobs', value: (jobsData.jobs || []).length },
        { label: 'Total Applications', value: (appsData.applications || []).length },
    ]);
    
    renderRecentApplications(appsData.applications || []);
    renderPipelineChart(appsData.applications || []);
    
    populateClientDropdown(allClients, 'jobClient');
}

async function loadJobsPage() {
    const container = document.getElementById('jobsListRecruiter');
    container.innerHTML = '<div class="loading show"><div class="spinner"></div></div>';
    
    const response = await fetch(`${API_BASE_URL}/jobs`, {
        headers: { 'Authorization': `Bearer ${authToken}` }
    });
    const data = await response.json();
    displayJobsForRecruiter(data.jobs || []);
    
    // Also load clients for the modals if not already loaded
    if (allClients.length === 0) {
        const clientsResponse = await fetch(`${API_BASE_URL}/clients`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        const clientsData = await clientsResponse.json();
        allClients = clientsData.clients || [];
    }
    populateClientDropdown(allClients, 'jobClient');
    populateClientDropdown(allClients, 'updateJobClient');
}

async function loadClientsPage() {
    const container = document.getElementById('clientsList');
    container.innerHTML = '<div class="loading show"><div class="spinner"></div></div>';
    
    const response = await fetch(`${API_BASE_URL}/clients`, {
        headers: { 'Authorization': `Bearer ${authToken}` }
    });
    const data = await response.json();
    allClients = data.clients || []; // Update cache
    displayClients(allClients);
}

// UPDATED: Load Profile Page
function loadProfilePage() {
    // 1. Populate Display View
    document.getElementById('profileDisplayName').textContent = currentProfile.full_name || 'N/A';
    document.getElementById('profileDisplayEmail').textContent = currentProfile.email || 'N/A';
    document.getElementById('profileDisplayDomain').textContent = currentProfile.domain || 'Not set';

    const socialsContainer = document.getElementById('profileDisplaySocials');
    socialsContainer.innerHTML = ''; // Clear old icons
    if (currentProfile.linkedin_url) {
        socialsContainer.innerHTML += `<a href="${currentProfile.linkedin_url}" target="_blank" title="LinkedIn"><i class="fab fa-linkedin"></i></a>`;
    }
    if (currentProfile.github_url) {
        socialsContainer.innerHTML += `<a href="${currentProfile.github_url}" target="_blank" title="GitHub"><i class="fab fa-github"></i></a>`;
    }
    if (currentProfile.portfolio_url) {
        socialsContainer.innerHTML += `<a href="${currentProfile.portfolio_url}" target="_blank" title="Portfolio"><i class="fas fa-globe"></i></a>`;
    }
    if (currentProfile.twitter_url) {
        socialsContainer.innerHTML += `<a href="${currentProfile.twitter_url}" target="_blank" title="Twitter"><i class="fab fa-twitter"></i></a>`;
    }
    if (socialsContainer.innerHTML === '') {
        socialsContainer.innerHTML = '<p style="color: var(--text-light); font-size: 0.9rem;">No social links added.</p>';
    }

    // Populate Resume Status
    const resumeStatusContainer = document.getElementById('profileDisplayResumeStatus');
    if (currentProfile.resume_path) {
        // FIX: Changed from <a> tag to <button> to call internal function
        resumeStatusContainer.innerHTML = `
            <p style="color: var(--text-light); margin-bottom: 1rem;">Your default resume is on file.</p>
            <button class="btn btn-outline" onclick="viewOwnResume()">View Current Resume</button>
        `;
    } else {
        resumeStatusContainer.innerHTML = '<p style="color: var(--text-light);">No default resume uploaded.</p>';
    }

    // 2. Populate Edit Form (for when user clicks "Edit")
    document.getElementById('profileName').value = currentProfile.full_name;
    document.getElementById('profileEmail').value = currentProfile.email;
    document.getElementById('profileDomain').value = currentProfile.domain || '';
    document.getElementById('linkedin_url').value = currentProfile.linkedin_url || '';
    document.getElementById('github_url').value = currentProfile.github_url || '';
    document.getElementById('portfolio_url').value = currentProfile.portfolio_url || '';
    document.getElementById('twitter_url').value = currentProfile.twitter_url || '';

    if (currentProfile.resume_path) {
        // This link is fine, it's just text
        document.getElementById('resumeStatus').innerHTML = `
            <p><strong>Current Resume:</strong></p>
            <a href="${BACKEND_BASE_URL}${currentProfile.resume_path}" target="_blank" class="btn btn-sm btn-outline">View Resume</a>
        `;
    } else {
        document.getElementById('resumeStatus').innerHTML = '<p style="color: var(--text-light);">No default resume uploaded.</p>';
    }

    // 3. Set default view
    toggleProfileView(false);
}

// =================================================================
// FORM HANDLERS (Create, Update, Delete)
// =================================================================

async function handleCreateClient(e) {
    e.preventDefault();
    
    const data = {
        name: document.getElementById('clientName').value,
        industry: document.getElementById('clientIndustry').value,
        website: document.getElementById('clientWebsite').value,
        company_size: parseInt(document.getElementById('clientSize').value) || undefined,
    };
    
    try {
        const response = await fetch(`${API_BASE_URL}/clients`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}` },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showAlert('Client created successfully!', 'success');
            hideModal('createClientModal');
            e.target.reset();
            loadClientsPage(); 
            loadDashboard();
        } else {
            showAlert(result.message || 'Failed to create client', 'error');
        }
    } catch (error) {
        showAlert('Network error. Please try again.', 'error');
        console.error(error);
    }
}

async function handleCreateJob(e) {
    e.preventDefault();
    
    const data = {
        client_id: document.getElementById('jobClient').value,
        title: document.getElementById('jobTitle').value,
        domain: document.getElementById('jobDomain').value,
        location: document.getElementById('jobLocation').value,
        job_type: document.getElementById('jobType').value,
        description: document.getElementById('jobDescription').value,
        requirements: document.getElementById('jobRequirements').value,
        salary_range: document.getElementById('jobSalary').value,
    };
    
    try {
        const response = await fetch(`${API_BASE_URL}/jobs`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}` },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showAlert('Job posted successfully!', 'success');
            hideModal('createJobModal');
            e.target.reset();
            loadJobsPage();
            loadDashboard();
        } else {
            showAlert(result.message || 'Failed to post job', 'error');
        }
    } catch (error) {
        showAlert('Network error. Please try again.', 'error');
        console.error(error);
    }
}

// NEW: Handle Update Job
async function handleUpdateJob(e) {
    e.preventDefault();
    const jobId = document.getElementById('updateJobId').value;

    const data = {
        client_id: document.getElementById('updateJobClient').value,
        title: document.getElementById('updateJobTitle').value,
        domain: document.getElementById('updateJobDomain').value,
        location: document.getElementById('updateJobLocation').value,
        job_type: document.getElementById('updateJobType').value,
        description: document.getElementById('updateJobDescription').value,
        requirements: document.getElementById('updateJobRequirements').value,
        salary_range: document.getElementById('updateJobSalary').value,
    };

    try {
        const response = await fetch(`${API_BASE_URL}/jobs/${jobId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}` },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showAlert('Job updated successfully!', 'success');
            hideModal('updateJobModal');
            e.target.reset();
            loadJobsPage(); // Refresh jobs list
            loadDashboard(); // Refresh dashboard stats
        } else {
            showAlert(result.message || 'Failed to update job', 'error');
        }
    } catch (error) {
        showAlert('Network error. Please try again.', 'error');
        console.error(error);
    }
}

// NEW: Handle Delete Job
async function handleDeleteJob(jobId) {
    // NOTE: Using window.confirm. For a better UX, replace with a custom modal.
    if (!confirm('Are you sure you want to delete this job? This action cannot be undone.')) {
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/jobs/${jobId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        
        if (response.ok) {
            showAlert('Job deleted successfully!', 'success');
            loadJobsPage(); // Refresh jobs list
            loadDashboard(); // Refresh dashboard stats
        } else {
            const result = await response.json();
            showAlert(result.message || 'Failed to delete job', 'error');
        }
    } catch (error) {
        showAlert('Network error. Please try again.', 'error');
        console.error(error);
    }
}

async function handleApplyJob(e) {
    e.preventDefault();
    
    const jobId = document.getElementById('applyJobId').value;
    const resumeFile = document.getElementById('applyResume').files[0];
    
    const formData = new FormData();
    formData.append('job_id', jobId);
    if (resumeFile) {
        formData.append('resume', resumeFile);
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/applications`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${authToken}` },
            body: formData
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showAlert('Application submitted successfully!', 'success');
            hideModal('applyJobModal');
            e.target.reset();
            loadDashboard(); // Refresh applicant dashboard
        } else {
            showAlert(result.message || 'Failed to submit application', 'error');
        }
    } catch (error) {
        showAlert('Network error. Please try again.', 'error');
        console.error(error);
    }
}

async function handleProfileUpdate(e) {
    e.preventDefault();
    
    // FIX: Send 'undefined' for empty fields so they are omitted from JSON
    const data = {
        full_name: document.getElementById('profileName').value,
        domain: document.getElementById('profileDomain').value || undefined,
        linkedin_url: document.getElementById('linkedin_url').value || undefined,
        github_url: document.getElementById('github_url').value || undefined,
        portfolio_url: document.getElementById('portfolio_url').value || undefined,
        twitter_url: document.getElementById('twitter_url').value || undefined,
    };
    
    try {
        const response = await fetch(`${API_BASE_URL}/profile`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}` },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showAlert('Profile updated successfully!', 'success');
            
            currentUser.full_name = document.getElementById('profileName').value; 
            currentProfile = result; // Update local profile
            localStorage.setItem('user', JSON.stringify(currentUser));
            document.getElementById('userWelcome').textContent = `Welcome, ${currentUser.full_name}`;
            
            loadProfilePage(); // Reload profile page to show display view
            toggleProfileView(false); // Switch back to display view

        } else {
            showAlert(result.message || 'Failed to update profile', 'error');
        }
    } catch (error) {
        showAlert('Network error. Please try again.', 'error');
        console.error(error);
    }
}

async function handleResumeUpload(e) {
    e.preventDefault();
    const resumeFile = document.getElementById('profileResume').files[0];
    if (!resumeFile) {
        showAlert('Please select a file to upload.', 'error');
        return;
    }
    
    const formData = new FormData();
    formData.append('resume', resumeFile);
    
    try {
        const response = await fetch(`${API_BASE_URL}/profile/resume`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${authToken}` },
            body: formData
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showAlert('Resume uploaded successfully!', 'success');
            currentProfile.resume_path = result.resume_path;
            loadProfilePage(); // Refresh the profile page
            e.target.reset();
        } else {
            showAlert(result.message || 'Failed to upload resume', 'error');
        }
    } catch (error) {
        showAlert('Network error. Please try again.', 'error');
        console.error(error);
    }
}

async function updateApplicationStatus(applicationId, status, jobId, jobTitle) {
    if (!status) return;

    console.log("Updating application:", applicationId, "to", status);

    if (!applicationId || applicationId === 'undefined') {
        showAlert('Error: Application ID is missing. Cannot update status.', 'error');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/applications/${applicationId}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}` },
            body: JSON.stringify({ status })
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showAlert('Application status updated!', 'success');
            openJobApplicationsModal(jobId, jobTitle);
            loadDashboard();
        } else {
            showAlert(result.message || 'Failed to update status', 'error');
        }
    } catch (error) {
        showAlert('Network error. Please try again.', 'error');
        console.error(error);
    }
}

function handleContactApplicant(e) {
    e.preventDefault();
    const email = document.getElementById('contactApplicantEmail').value;
    const subject = document.getElementById('contactSubject').value;
    const message = document.getElementById('contactMessage').value;

    if (!email) {
        showAlert('Could not find applicant email.', 'error');
        return;
    }

    const mailtoLink = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
    window.location.href = mailtoLink;
}


// =================================================================
// DISPLAY & RENDER FUNCTIONS
// =================================================================

// UPDATED: Open Apply Modal
function openApplyModal(jobId) {
    document.getElementById('applyJobId').value = jobId;
    
    // NEW: Check for default resume
    const statusEl = document.getElementById('applyResumeStatus');
    const helpTextEl = document.getElementById('applyResumeHelpText');
    const labelEl = document.getElementById('applyResumeLabel');

    if (currentProfile && currentProfile.resume_path) {
        statusEl.innerHTML = `
            <p style="color: var(--secondary); font-weight: 500;">
                ✓ Your default resume will be used.
            </p>
        `;
        labelEl.textContent = 'Upload a different resume (Optional)';
        helpTextEl.textContent = 'If you upload a new file, it will be used for this application only.';
    } else {
        statusEl.innerHTML = `
            <p style="color: var(--warning); font-weight: 500;">
                ! You do not have a default resume.
            </p>
        `;
        labelEl.textContent = 'Upload Resume *';
        helpTextEl.textContent = 'Please upload a resume for this application.';
    }

    showModal('applyJobModal');
}

// NEW: Open Update Job Modal
function openUpdateJobModal(jobString) {
    try {
        // FIX: Unescape the string before parsing
        const unescapedString = unescapeHTML(jobString);
        const job = JSON.parse(unescapedString);

        // Populate the form fields
        document.getElementById('updateJobId').value = job.id;
        document.getElementById('updateJobTitle').value = job.title;
        document.getElementById('updateJobDomain').value = job.domain;
        document.getElementById('updateJobLocation').value = job.location;
        document.getElementById('updateJobType').value = job.job_type;
        document.getElementById('updateJobDescription').value = job.description;
        document.getElementById('updateJobRequirements').value = job.requirements;
        document.getElementById('updateJobSalary').value = job.salary_range || '';
        
        // Populate and set the selected client
        const clientSelect = document.getElementById('updateJobClient');
        populateClientDropdown(allClients, 'updateJobClient');
        clientSelect.value = job.client_id;

        showModal('updateJobModal');
    } catch (error) {
        console.error("Could not parse job data for update:", error);
        showAlert('Error: Could not load job data for editing.', 'error');
    }
}

async function openJobApplicationsModal(jobId, jobTitle) {
    const modalBody = document.getElementById('jobAppsModalBody');
    document.getElementById('jobAppsModalTitle').textContent = `Applications for: ${jobTitle}`;
    modalBody.innerHTML = '<div class="loading show"><div class="spinner"></div></div>';
    showModal('viewApplicationsModal');
    
    try {
        const response = await fetch(`${API_BASE_URL}/applications/job/${jobId}`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        const data = await response.json();
        
        if (!response.ok) throw new Error(data.message || 'Failed to fetch applications');
        
        const applications = data.applications || [];
        
        if (applications.length === 0) {
            modalBody.innerHTML = '<p style="color: var(--text-light);">No applications received for this job yet.</p>';
            return;
        }
        
        modalBody.innerHTML = `
            <table>
                <thead>
                    <tr>
                        <th>Applicant</th>
                        <th>ATS Score</th>
                        <th>Status</th>
                        <th>Applied On</th>
                        <th>Profile</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${applications.map(app => `
                        <tr>
                            <td><strong>${app.applicant_name}</strong></td>
                            <td><strong style="color: var(--primary);">${app.ats_score}/100</strong></td>
                            <td><span class="badge badge-${app.status}">${app.status}</span></td>
                            <td>${formatDate(app.created_at)}</td>
                            
                            <td>
                                <button class="btn btn-sm btn-outline" onclick="viewApplicantProfile('${app.applicant_id}')">
                                    View Profile
                                </button>
                            </td>

                            <td>
                                <select onchange="updateApplicationStatus('${app.application_id}', this.value, '${jobId}', '${jobTitle}')" style="padding: 0.25rem;">
                                    <option value="">Change Status</option>
                                    <option value="screening" ${app.status === 'screening' ? 'selected' : ''}>Screening</option>
                                    <option value="interview" ${app.status === 'interview' ? 'selected' : ''}>Interview</option>
                                    <option value="offer" ${app.status === 'offer' ? 'selected' : ''}>Offer</option>
                                    <option value="hired" ${app.status === 'hired' ? 'selected' : ''}>Hired</option>
                                    <option value="rejected" ${app.status === 'rejected' ? 'selected' : ''}>Rejected</option>
                                </select>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
        
    } catch (error) {
        console.error(error);
        modalBody.innerHTML = `<p style="color: var(--danger);">${error.message}</p>`;
    }
}

async function viewApplicantProfile(applicantId) {
    if (!applicantId || applicantId === 'undefined') {
        showAlert('Could not find applicant ID. Has backend been updated?', 'error');
        return;
    }

    showPage('applicantProfilePage');
    document.getElementById('applicantProfileLoading').classList.add('show');
    document.getElementById('applicantProfileContent').classList.add('hidden');
    // FIX: Show the contact form for recruiters
    document.getElementById('contactApplicantCard').classList.remove('hidden');

    try {
        const response = await fetch(`${API_BASE_URL}/recruiter/applicant-profile/${applicantId}`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        if (!response.ok) {
            throw new Error('Failed to fetch applicant profile');
        }

        const profileData = await response.json();
        
        // --- THIS IS THE FIX ---
        // Check for .profile (like user's own), then .applicantProfile (logical guess), then root
        const profile = profileData.profile || profileData.applicantProfile || profileData;
        // --- END FIX ---

        document.getElementById('applicantCardName').textContent = profile.full_name;
        document.getElementById('applicantProfileName').textContent = `${profile.full_name}'s Profile`;
        document.getElementById('applicantCardDomain').textContent = profile.domain || 'No domain specified';
        
        const socialsContainer = document.getElementById('applicantCardSocials');
        socialsContainer.innerHTML = '';
        if (profile.linkedin_url) {
            socialsContainer.innerHTML += `
                <a href="${profile.linkedin_url}" target="_blank">
                    <i class="fab fa-linkedin"></i> LinkedIn
                </a>`;
        }
        if (profile.github_url) {
            socialsContainer.innerHTML += `
                <a href="${profile.github_url}" target="_blank">
                    <i class="fab fa-github"></i> GitHub
                </a>`;
        }
        if (profile.portfolio_url) {
            socialsContainer.innerHTML += `
                <a href="${profile.portfolio_url}" target="_blank">
                    <i class="fas fa-globe"></i> Portfolio
                </a>`;
        }
        if (profile.twitter_url) {
            socialsContainer.innerHTML += `
                <a href="${profile.twitter_url}" target="_blank">
                    <i class="fab fa-twitter"></i> Twitter
                </a>`;
        }
        if (socialsContainer.innerHTML === '') {
            socialsContainer.innerHTML = '<p style="color: var(--text-light); font-size: 0.9rem;">No social links provided.</p>';
        }

        document.getElementById('contactApplicantEmail').value = profile.email;
        
        // --- START: FIX for .split() on undefined ---
        const firstName = (profile.full_name && typeof profile.full_name === 'string') ? profile.full_name.split(' ')[0] : 'there';
        document.getElementById('contactMessage').placeholder = `Hi ${firstName}, ...`;
        // --- END: FIX ---

        document.getElementById('contactMessage').value = ""; // Clear old message

        const resumeEmbed = document.getElementById('applicantResumeEmbed');
        if (profile.resume_path) {
            resumeEmbed.src = `${BACKEND_BASE_URL}${profile.resume_path}`;
        } else {
            resumeEmbed.srcdoc = '<div style="padding: 2rem; color: var(--text-light); font-family: Inter, sans-serif;">No resume was provided by the applicant.</div>';
        }

        document.getElementById('applicantProfileLoading').classList.remove('show');
        document.getElementById('applicantProfileContent').classList.remove('hidden');

    } catch (error) {
        console.error('Error loading applicant profile:', error);
        showAlert(error.message, 'error');
        document.getElementById('applicantProfileLoading').classList.remove('show');
        document.getElementById('applicantProfilePage').innerHTML = `<p style="color: var(--danger);">Could not load applicant profile. ${error.message}</p>`;
    }
}

// NEW: Function to view user's own resume in the profile viewer
function viewOwnResume() {
    const profile = currentProfile; // Use the already-loaded profile

    // 1. Show the page
    showPage('applicantProfilePage');
    document.getElementById('applicantProfileLoading').classList.add('show');
    document.getElementById('applicantProfileContent').classList.add('hidden');
    
    // 2. Hide recruiter-specific stuff
    document.getElementById('contactApplicantCard').classList.add('hidden');

    // 3. Populate fields
    document.getElementById('applicantCardName').textContent = profile.full_name;
    document.getElementById('applicantProfileName').textContent = "My Resume Viewer";
    document.getElementById('applicantCardDomain').textContent = profile.domain || 'No domain specified';
    
    // 4. Populate Socials
    const socialsContainer = document.getElementById('applicantCardSocials');
    socialsContainer.innerHTML = '';
    if (profile.linkedin_url) socialsContainer.innerHTML += `<a href="${profile.linkedin_url}" target="_blank"><i class="fab fa-linkedin"></i> LinkedIn</a>`;
    if (profile.github_url) socialsContainer.innerHTML += `<a href="${profile.github_url}" target="_blank"><i class="fab fa-github"></i> GitHub</a>`;
    if (profile.portfolio_url) socialsContainer.innerHTML += `<a href="${profile.portfolio_url}" target="_blank"><i class="fas fa-globe"></i> Portfolio</a>`;
    if (profile.twitter_url) socialsContainer.innerHTML += `<a href="${profile.twitter_url}" target="_blank"><i class="fab fa-twitter"></i> Twitter</a>`;
    if (socialsContainer.innerHTML === '') socialsContainer.innerHTML = '<p style="color: var(--text-light); font-size: 0.9rem;">No social links provided.</p>';

    // 5. Populate Resume
    const resumeEmbed = document.getElementById('applicantResumeEmbed');
    if (profile.resume_path) {
        resumeEmbed.src = `${BACKEND_BASE_URL}${profile.resume_path}`;
    } else {
        resumeEmbed.srcdoc = '<div style="padding: 2rem; color: var(--text-light); font-family: Inter, sans-serif;">You have not uploaded a resume.</div>';
    }

    // 6. Show content
    document.getElementById('applicantProfileLoading').classList.remove('show');
    document.getElementById('applicantProfileContent').classList.remove('hidden');
}


function updateStats(container, stats) {
    container.innerHTML = stats.map(stat => `
        <div class="stat-card">
            <div class="stat-value">${stat.value}</div>
            <div class="stat-label">${stat.label}</div>
        </div>
    `).join('');
}

function displayJobsForApplicant(jobs) {
    const container = document.getElementById('jobsListApplicant');
    if (jobs.length === 0) {
        container.innerHTML = '<p style="color: var(--text-light);">No jobs available matching your domain.</p>';
        return;
    }
    
    container.innerHTML = `<div class="grid grid-2">${jobs.map(job => `
        <div class="job-card">
            <div class="job-title">${job.title}</div>
            <div class="job-meta">
                <span>📍 ${job.location}</span>
                <span>🕒 ${job.job_type}</span>
                <span>🏢 ${job.company_name || 'N/A'}</span>
            </div>
            <p style="margin: 1rem 0; color: var(--text-light);">${truncate(job.description, 150)}</p>
            <div style="display: flex; gap: 0.5rem; align-items: center; justify-content: space-between;">
                <span class="badge badge-active">${job.domain}</span>
                <button class="btn btn-primary btn-sm" onclick="openApplyModal('${job.id}')">Apply Now</button>
            </div>
        </div>
    `).join('')}</div>`;
}

function displayMyApplications(applications) {
    const container = document.getElementById('myApplicationsList');
    if (applications.length === 0) {
        container.innerHTML = '<p style="color: var(--text-light);">You haven\'t applied to any jobs yet.</p>';
        return;
    }
    
    container.innerHTML = `
        <table>
            <thead>
                <tr>
                    <th>Job Title</th>
                    <th>Company</th>
                    <th>Status</th>
                    <th>ATS Score</th>
                    <th>Applied On</th>
                </tr>
            </thead>
            <tbody>
                ${applications.map(app => `
                    <tr>
                        <td><strong>${app.job_title}</strong></td>
                        <td>${app.company_name}</td>
                        <td><span class="badge badge-${app.status}">${app.status}</span></td>
                        <td>${app.ats_score}/100</td>
                        <td>${formatDate(app.created_at)}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

function displayClients(clients) {
    const container = document.getElementById('clientsList');
    if (clients.length === 0) {
        container.innerHTML = '<p style="color: var(--text-light);">No clients yet. Add your first client!</p>';
        return;
    }
    
    container.innerHTML = `
        <table>
            <thead>
                <tr>
                    <th>Company Name</th>
                    <th>Industry</th>
                    <th>Size</th>
                    <th>Website</th>
                </tr>
            </thead>
            <tbody>
                ${clients.map(client => `
                    <tr>
                        <td><strong>${client.name}</strong></td>
                        <td>${client.industry || 'N/A'}</td>
                        <td>${client.company_size || 'N/A'}</td>
                        <td>${client.website ? `<a href="${client.website}" target="_blank" class="btn btn-sm btn-outline">Visit</a>` : 'N/A'}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

// UPDATED: Display Recruiter's Jobs
function displayJobsForRecruiter(jobs) {
    const container = document.getElementById('jobsListRecruiter');
    if (jobs.length === 0) {
        container.innerHTML = '<p style="color: var(--text-light);">No jobs posted yet. Create your first job!</p>';
        return;
    }
    
    container.innerHTML = `
        <table>
            <thead>
                <tr>
                    <th>Job Title</th>
                    <th>Client</th>
                    <th>Domain</th>
                    <th>Apps</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
                ${jobs.map(job => {
                    // FIX: Pass the job string correctly
                    const jobString = JSON.stringify(job).replace(/'/g, "&apos;").replace(/"/g, "&quot;");
                    
                    return `
                    <tr>
                        <td><strong>${job.title}</strong></td>
                        <td>${job.client_name}</td>
                        <td>${job.domain}</td>
                        <td>${job.application_count || 0}</td>
                        <td style="display: flex; gap: 0.5rem;">
                            <button class="btn btn-sm btn-primary" onclick="openJobApplicationsModal('${job.id}', '${job.title}')">View Apps</button>
                            <button class="btn btn-sm btn-outline" onclick='openUpdateJobModal(\`${jobString}\`)'>Update</button>
                            <button class="btn btn-sm btn-danger" onclick="handleDeleteJob('${job.id}')">Delete</button>
                        </td>
                    </tr>
                `}).join('')}
            </tbody>
        </table>
    `;
}

function renderRecentApplications(applications) {
    const container = document.getElementById('recentApplicationsList');
    const recentApps = (applications || []).slice(0, 5);
    
    if (recentApps.length === 0) {
        container.innerHTML = '<p style="color: var(--text-light);">No applications received yet.</p>';
        return;
    }
    
    container.innerHTML = recentApps.map(app => `
        <div style="padding: 0.75rem 0; border-bottom: 1px solid var(--border);">
            <strong>${app.applicant_name}</strong> applied for ${app.job_title}
            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 0.25rem;">
                <span class="badge badge-${app.status}">${app.status}</span>
                <span style="font-size: 0.9rem; color: var(--primary); font-weight: 600;">ATS: ${app.ats_score}/100</span>
            </div>
        </div>
    `).join('');
}

function renderPipelineChart(applications) {
    const container = document.getElementById('pipelineChart');
    const statusCounts = {
        applied: 0,
        screening: 0,
        interview: 0,
        offer: 0,
        hired: 0,
        rejected: 0,
    };
    
    (applications || []).forEach(app => {
        if (statusCounts.hasOwnProperty(app.status)) {
            statusCounts[app.status]++;
        }
    });
    
    const total = (applications || []).length;
    if (total === 0) {
        container.innerHTML = '<p style="color: var(--text-light);">No application data to display.</p>';
        return;
    }
    
    container.innerHTML = Object.entries(statusCounts).map(([status, count]) => {
        const percentage = total > 0 ? (count / total * 100).toFixed(0) : 0;
        if (count === 0) return '';
        
        return `
            <div class="bar-group">
                <div class="bar-label">${status}</div>
                <div classReadMe: "bar-container">
                    <div class="bar" style="width: ${percentage}%;">${count}</div>
                </div>
            </div>
        `;
    }).join('');
}


// UPDATED: Populate Client Dropdown
function populateClientDropdown(clients, selectElementId) {
    const select = document.getElementById(selectElementId);
    if (!clients || clients.length === 0) {
        select.innerHTML = '<option value="">No clients found. Please add a client first.</option>';
        return;
    }
    select.innerHTML = '<option value="">Select Client</option>' + 
        clients.map(client => `<option value="${client.id}">${client.name}</option>`).join('');
}

// =================================================================
// UTILITY FUNCTIONS
// =================================================================

// NEW: Helper to unescape HTML entities for JSON parsing
function unescapeHTML(str) {
    if (!str) return null;
    return str.replace(/&apos;/g, "'").replace(/&quot;/g, '"');
}

function showModal(modalId) {
    document.getElementById(modalId).classList.add('show');
}

function hideModal(modalId) {
    document.getElementById(modalId).classList.remove('show');
}

function showAlert(message, type) {
    const alert = document.getElementById('alert');
    alert.textContent = message;
    alert.className = `alert alert-${type} show`;
    
    setTimeout(() => {
        alert.classList.remove('show');
    }, 4000);
}

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    if (isNaN(date)) return 'Invalid Date';
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function truncate(str, length) {
    if (!str) return '';
    return str.length > length ? str.substring(0, length) + '...' : str;
}

