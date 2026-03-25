# OnTheBoard Frontend

Manager backoffice for the OnTheBoard onboarding automation system.

## 🎯 Overview

OnTheBoard frontend is a **manager-only backoffice** for creating and managing event-based onboarding schedules. Employees interact with the system exclusively through **Slack**, not the web interface.

Built with Next.js 14, TypeScript, and Tailwind CSS.

## 📦 Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Authentication**: Google OAuth 2.0
- **State Management**: React Hooks + API Client
- **HTTP Client**: Fetch API

## 🚀 Features

### Manager Backoffice (Web Interface)

#### 📊 Dashboard (`/dashboard`)

- System-wide statistics overview
- Active onboarding tracking
- User progress monitoring
- Real-time completion metrics
- Overdue event alerts

#### 📅 Schedule Management (`/schedules`)

- Create and edit onboarding schedules
- Activate/deactivate schedules
- Schedule-specific event management
- Inline event editing
- Drag-and-drop event ordering

#### ✉️ User Invitation (`/invite`)

- Send email invitations to new users
- Role assignment (User/Manager)
- Invitation tracking
- Notes and metadata support

#### 🗓️ Calendar View (`/calendar`)

- Visualize complete onboarding timeline
- Schedule overview and planning
- Event distribution analysis

### Employee Experience (Slack Only)

Employees **do not** use the web interface. All onboarding interactions happen through:

- **Slack notifications** for event reminders
- **Slack messages** for task assignments
- **Slack interactive components** for quiz taking
- **Slack threads** for meeting coordination
- **Slack status updates** for progress tracking

The backoffice simply manages the schedule that drives Slack automation.

## 🏗️ Project Structure

```
frontend/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── calendar/          # Calendar view page
│   │   ├── dashboard/         # Manager dashboard
│   │   ├── invite/            # User invitation page
│   │   ├── login/             # Authentication page
│   │   ├── schedules/         # Schedule management
│   │   ├── layout.tsx         # Root layout
│   │   ├── page.tsx           # Home page (redirect)
│   │   └── providers.tsx      # Context providers
│   ├── components/            # Reusable components
│   │   ├── Button.tsx         # Button component
│   │   ├── Card.tsx           # Card components
│   │   ├── CalendarView.tsx   # Calendar visualization
│   │   ├── EventsList.tsx     # Events management modal
│   │   ├── Input.tsx          # Input component
│   │   ├── Layout.tsx         # App layout with navigation
│   │   └── LoadingSpinner.tsx # Loading indicator
│   └── lib/                   # Utilities and hooks
│       ├── api.ts             # API client
│       ├── auth.ts            # Authentication hooks
│       └── hooks.ts           # Custom React hooks
├── public/                    # Static assets
└── package.json              # Dependencies
```

## 🎨 Component Library

### Core Components

#### Button

```tsx
<Button variant="primary" size="md" isLoading={false}>
  Click me
</Button>
```

Variants: `primary`, `secondary`, `danger`, `ghost`, `outline`
Sizes: `sm`, `md`, `lg`

#### Card

```tsx
<Card>
  <CardHeader>
    <CardTitle>Title</CardTitle>
  </CardHeader>
  <CardContent>Content goes here</CardContent>
</Card>
```

#### Input

```tsx
<Input label="Email" type="email" required placeholder="user@example.com" />
```

### Feature Components

#### EventsList

Event management modal with:

- Create/edit/delete events
- Event type selection
- Time and duration settings
- Inline editing

#### CalendarView

Timeline visualization with:

- Week-by-week grid view
- Event timeline
- Color-coded event types
- Interactive event details

## 🔐 Authentication Flow

1. Manager visits login page
2. Clicks "Sign in with Google"
3. Google OAuth redirects to callback
4. Backend validates manager role
5. JWT token issued and stored
6. Redirect to dashboard

**Note**: Only managers can access the web interface. Regular users interact via Slack.

## 📡 API Integration

The frontend communicates with the backend via the API client (`lib/api.ts`):

```typescript
// Example usage
const events = await apiClient.getTodayEvents();
await apiClient.completeEvent(eventId, result);
```

Key API methods:

- Authentication: `login()`, `logout()`, `getMe()`
- Schedules: `getSchedules()`, `createSchedule()`, `updateSchedule()`
- Events: `getEvents()`, `createEvent()`, `updateEvent()`
- Progress: `getDashboardStats()`, `getUserProgress()`, `getTodayEvents()`

## 🎯 User Flows

### Manager Workflow (Backoffice)

1. Login → Dashboard
2. Review team progress and statistics
3. Create/edit schedules in `/schedules`
4. Add events to schedules (Quiz, Meeting, Task)
5. Invite new users in `/invite`
6. Monitor completion timeline in `/calendar`
7. Track real-time progress in `/dashboard`

### Employee Workflow (Slack Only)

1. Receive invitation email
2. Sign up via Google OAuth
3. Onboarding instance created automatically
4. **All interactions via Slack**:
   - Morning notification: "Today's tasks"
   - Event reminders before scheduled time
   - Interactive quiz/task completion
   - Meeting coordination
   - Progress updates
5. Manager monitors from backoffice

## 🚀 Getting Started

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

## 🌐 Environment Variables

Create a `.env.local` file:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your_google_client_id
```

## 📱 Responsive Design

All pages are fully responsive with breakpoints:

- Mobile: `< 768px`
- Tablet: `768px - 1024px`
- Desktop: `> 1024px`

## 🎨 Design System

### Colors

- Primary: Blue (`blue-600`)
- Success: Green (`green-600`)
- Warning: Yellow (`yellow-600`)
- Danger: Red (`red-600`)
- Neutral: Gray (`gray-50` to `gray-900`)

### Typography

- Headings: `font-bold`
- Body: `font-normal`
- Small: `text-sm`
- Large: `text-lg`

### Spacing

- Consistent use of Tailwind spacing scale
- Card padding: `p-6`
- Button padding: Size-dependent
- Grid gaps: `gap-4` or `gap-6`

## 🧪 Testing

```bash
# Run tests (when implemented)
npm test

# Run e2e tests
npm run test:e2e
```

## 📝 Key Features Implementation

### Event Type Icons

- Quiz: 📝
- Meeting: 👥
- Task: ✓

### Status Colors

- Completed: Green
- Pending: Yellow
- Overdue: Red
- Not Started: Gray

### Interactive Elements

- Hover effects on all clickable items
- Loading states for async operations
- Error handling with user feedback
- Success notifications

## 🔄 State Management

The app uses React hooks for state management:

- `useAuth()` - Authentication state
- `useSchedules()` - Schedule data
- `useEvents()` - Event data
- `useTodayEvents()` - Today's events
- `useDashboardStats()` - Dashboard statistics
- `useUserProgress()` - User progress tracking

## 🚧 Future Enhancements

- [ ] Real-time notifications (WebSocket) for manager alerts
- [ ] Advanced filtering and search in dashboard
- [ ] Bulk operations for schedule management
- [ ] Export progress reports (CSV, PDF)
- [ ] Schedule templates library
- [ ] Analytics dashboard with charts
- [ ] Audit log for all changes
- [ ] Multi-tenant support
- [ ] Custom event types
- [ ] Slack integration monitoring UI

## 🤝 Contributing

1. Follow the existing code style
2. Use TypeScript for all new files
3. Add proper prop types and interfaces
4. Test responsive design
5. Update documentation

## 📄 License

MIT
