# Action Board - Architecture Plan

## Project Overview
A web-based task management tool where users can create, edit, and drag task boxes on a visual board. Each user has their own profile with persistent data stored in browser local storage.

## Technology Stack
- **Frontend**: Vanilla JavaScript, HTML5, CSS3
- **Storage**: Browser Local Storage API
- **Rich Text Editing**: ContentEditable API with basic formatting controls
- **Drag & Drop**: Native HTML5 Drag and Drop API

## System Architecture

### High-Level Architecture
```mermaid
graph TB
    subgraph "Browser Environment"
        UI[User Interface]
        JS[Application Logic]
        LS[Local Storage]
    end
    
    UI --> JS
    JS --> UI
    JS --> LS
    LS --> JS
    
    style UI fill:#e1f5ff
    style JS fill:#fff4e1
    style LS fill:#e8f5e9
```

### Component Architecture
```mermaid
graph LR
    subgraph "UI Components"
        App[App Container]
        ProfileManager[Profile Manager]
        TaskBoard[Task Board]
        Toolbar[Toolbar]
        TaskBox[Task Box]
        Modal[Modal Dialog]
    end
    
    App --> ProfileManager
    App --> TaskBoard
    App --> Toolbar
    TaskBoard --> TaskBox
    App --> Modal
    
    style App fill:#ffecb3
    style ProfileManager fill:#b3e5fc
    style TaskBoard fill:#c8e6c9
    style Toolbar fill:#f8bbd0
    style TaskBox fill:#d1c4e9
    style Modal fill:#ffccbc
```

## Data Models

### Profile Data Structure
```javascript
{
  id: string,           // Unique profile identifier
  name: string,         // User's name
  createdAt: timestamp, // Profile creation date
  lastModified: timestamp // Last activity timestamp
}
```

### Task Data Structure
```javascript
{
  id: string,           // Unique task identifier
  profileId: string,    // Associated profile ID
  title: string,        // Task title
  content: string,      // Formatted HTML content
  x: number,            // X position on board
  y: number,            // Y position on board
  width: number,        // Box width
  height: number,       // Box height
  color: string,        // Box background color
  createdAt: timestamp,
  lastModified: timestamp
}
```

### Storage Schema
```javascript
// localStorage keys
'actionboard_profiles'   // Array of profile objects
'actionboard_tasks'      // Array of task objects
'actionboard_currentProfile'  // Currently selected profile ID
'actionboard_settings'   // Application settings
```

## Core Features

### 1. User Profile Management
- Create new profiles
- Select active profile
- Delete profiles (with confirmation)
- Display profile name in header
- Auto-switch to default profile on load

### 2. Task Box Management
- Create new task boxes
- Edit task content with rich text formatting
- Delete task boxes
- Resize task boxes
- Change box colors
- Z-index management (bring to front on click)

### 3. Drag and Drop
- Click and drag task boxes to reposition
- Visual feedback during drag (shadow, opacity)
- Boundary constraints (keep boxes within board)
- Smooth drag experience

### 4. Rich Text Editing
- Bold, italic, underline formatting
- Bullet lists
- Headings
- Text color
- Inline editing (contenteditable)

### 5. Data Persistence
- Auto-save on any change
- Load data on application start
- Export/Import profiles (optional feature)
- Clear data option

## File Structure
```
action-board/
├── index.html           # Main HTML structure
├── css/
│   └── styles.css       # All styling
├── js/
│   ├── app.js           # Main application entry point
│   ├── storage.js       # Local storage utilities
│   ├── profile.js       # Profile management
│   ├── task.js          # Task box logic
│   ├── drag.js          # Drag and drop functionality
│   ├── editor.js        # Rich text editor
│   └── utils.js         # Helper functions
└── plans/
    └── architecture-plan.md  # This file
```

## UI Layout

### Main Screen Layout
```
+--------------------------------------------------+
| Header: Profile Name | Settings | Help          |
+--------------------------------------------------+
| Toolbar: [+] [Color] [Export] [Import]          |
+--------------------------------------------------+
|                                                  |
|  Task Board (scrollable canvas)                  |
|  ┌─────────────┐  ┌─────────────┐               |
|  │  Task Box 1 │  │  Task Box 2 │               |
|  │             │  │             │               |
│  └─────────────┘  └─────────────┘               |
|                                                  |
+--------------------------------------------------+
```

### Profile Selection Modal
```
+----------------------------------------+
|  Select Profile                         |
+----------------------------------------+
|  [+] Create New Profile                |
+----------------------------------------+
|  • Profile 1            [Delete] [Load] |
|  • Profile 2            [Delete] [Load] |
|  • Profile 3            [Delete] [Load] |
+----------------------------------------+
|                    [Cancel]            |
+----------------------------------------+
```

## Key Technical Decisions

### Why ContentEditable for Rich Text?
- Native browser support, no external libraries needed
- Lightweight and fast
- Sufficient for basic formatting needs

### Why HTML5 Drag and Drop API?
- Native browser support
- Good performance for simple drag operations
- No external dependencies

### Why Local Storage?
- No backend required
- Data persists across sessions
- Simple API
- Sufficient for single-user, single-browser usage

### Data Flow
```mermaid
sequenceDiagram
    participant User
    participant UI
    participant Logic
    participant Storage
    
    User->>UI: Create task
    UI->>Logic: Task creation request
    Logic->>Logic: Generate ID, set defaults
    Logic->>UI: Render task box
    Logic->>Storage: Save task
    Storage-->>Logic: Confirm save
    
    User->>UI: Drag task
    UI->>Logic: Update position
    Logic->>UI: Update visual position
    Logic->>Storage: Save new position
    
    User->>UI: Edit content
    UI->>Logic: Content change
    Logic->>Storage: Save updated content
```

## Accessibility Considerations
- Keyboard navigation support
- ARIA labels for buttons and inputs
- Focus management for modals
- Sufficient color contrast
- Screen reader compatibility

## Browser Compatibility
- Modern browsers (Chrome, Firefox, Safari, Edge)
- Minimum versions supporting:
  - ContentEditable API
  - HTML5 Drag and Drop
  - Local Storage API
  - ES6 JavaScript features

## Future Enhancements (Optional)
- Task categorization/tags
- Search and filter tasks
- Task templates
- Undo/redo functionality
- Keyboard shortcuts
- Dark mode theme
- Export to PDF/image
- Cloud sync (when backend is added)

## Security Considerations
- Input sanitization for rich text content
- XSS prevention
- Data validation before storage
- Local storage size limits (~5-10MB)

## Performance Considerations
- Debounce save operations to avoid excessive writes
- Virtual rendering if many tasks (100+)
- Optimize drag operations (use requestAnimationFrame)
- Lazy load profile data if needed
