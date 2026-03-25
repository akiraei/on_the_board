# OnTheBoard - Backoffice Style Guide

## 🎨 Design Principles

OnTheBoard backoffice follows a clean, professional design language optimized for manager productivity and system monitoring.

**Target Users**: Managers/Admins only (employees use Slack)

### Core Principles

1. **Data-First**: Information density optimized for dashboards
2. **Consistent Patterns**: Reuse components across management views
3. **Visual Hierarchy**: Guide attention to critical metrics
4. **Efficient Actions**: Minimize clicks for common tasks
5. **Accessible by Default**: WCAG 2.1 AA compliance

---

## 🎨 Color Palette

### Primary Colors

```css
Blue (Primary):
- 50:  #EFF6FF (lightest background)
- 100: #DBEAFE (light background)
- 500: #3B82F6 (interactive elements)
- 600: #2563EB (primary buttons, links)
- 700: #1D4ED8 (hover states)
```

### Semantic Colors

```css
Success (Green):
- 100: #DCFCE7 (background)
- 600: #16A34A (text, icons)
- 800: #166534 (badges)

Warning (Yellow):
- 100: #FEF3C7 (background)
- 600: #CA8A04 (text, icons)
- 800: #854D0E (badges)

Danger (Red):
- 100: #FEE2E2 (background)
- 600: #DC2626 (text, icons)
- 700: #B91C1C (buttons)

Info (Purple):
- 100: #F3E8FF (background)
- 600: #9333EA (text, icons)
- 800: #6B21A8 (badges)
```

### Neutral Colors

```css
Gray:
- 50:  #F9FAFB (page background)
- 100: #F3F4F6 (card background)
- 200: #E5E7EB (borders, dividers)
- 300: #D1D5DB (disabled states)
- 500: #6B7280 (secondary text)
- 600: #4B5563 (tertiary text)
- 700: #374151 (body text)
- 900: #111827 (headings)
```

---

## 📝 Typography

### Font Family

- System font stack for optimal performance
- `font-sans`: Default for all text
- Fallback: `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto...`

### Type Scale

```tsx
// Headings
h1: text-3xl (30px) font-bold
h2: text-2xl (24px) font-bold
h3: text-xl (20px) font-semibold
h4: text-lg (18px) font-semibold

// Body
body: text-base (16px) font-normal
small: text-sm (14px) font-normal
tiny: text-xs (12px) font-normal
```

### Text Colors

- Primary: `text-gray-900`
- Secondary: `text-gray-600`
- Tertiary: `text-gray-500`
- Disabled: `text-gray-400`

---

## 🔲 Layout & Spacing

### Container Widths

```tsx
max-w-7xl: Main content container (1280px)
max-w-4xl: Modal dialogs (896px)
max-w-2xl: Forms, single-column content (672px)
```

### Spacing Scale

```tsx
0.5 = 2px  (tight spacing)
1   = 4px  (minimal spacing)
2   = 8px  (compact spacing)
3   = 12px (small spacing)
4   = 16px (base spacing)
6   = 24px (medium spacing)
8   = 32px (large spacing)
12  = 48px (extra large spacing)
```

### Grid System

```tsx
// Cards Grid
grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6

// Content Grid
grid grid-cols-1 md:grid-cols-2 gap-6
```

---

## 🎯 Component Patterns

### Cards

```tsx
<Card>
  <CardHeader>
    <CardTitle>Title</CardTitle>
  </CardHeader>
  <CardContent>
    {/* Content */}
  </CardContent>
</Card>

// Styling
- Background: bg-white
- Border: border border-gray-200
- Rounded: rounded-lg
- Shadow: shadow-sm
- Padding: p-6
```

### Buttons

#### Primary Button

```tsx
<Button variant="primary">Action</Button>
// Blue background, white text
// Use for: Main actions, form submissions
```

#### Secondary Button

```tsx
<Button variant="secondary">Action</Button>
// Gray background, dark text
// Use for: Alternative actions
```

#### Danger Button

```tsx
<Button variant="danger">Delete</Button>
// Red background, white text
// Use for: Destructive actions
```

#### Ghost Button

```tsx
<Button variant="ghost">Cancel</Button>
// Transparent background, gray text
// Use for: Cancel, dismiss, subtle actions
```

#### Outline Button

```tsx
<Button variant="outline">Previous</Button>
// Border only, transparent background
// Use for: Secondary navigation, pagination
```

### Status Badges

```tsx
// Completed
<span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium">
  COMPLETED
</span>

// Pending
<span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full text-xs font-medium">
  PENDING
</span>

// Overdue
<span className="bg-red-100 text-red-800 px-2 py-1 rounded-full text-xs font-medium">
  OVERDUE
</span>
```

### Icons & Emoji

Use emoji for visual interest and quick recognition:

- 🎯 Primary logo/brand
- 📊 Dashboard, statistics
- 📅 Schedules, calendar
- 📌 Today, current
- 👥 Meetings, people
- 📝 Quizzes, forms
- ✓ Tasks, completion
- ✉️ Invitations, email
- 📈 Progress, growth

---

## 📱 Responsive Breakpoints

```tsx
// Mobile First
Default: Mobile (< 768px)
md: Tablet (≥ 768px)
lg: Desktop (≥ 1024px)
xl: Large Desktop (≥ 1280px)

// Example Usage
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
```

---

## 🎭 Interactive States

### Hover States

```css
/* Buttons */
hover:bg-blue-700

/* Links */
hover:underline

/* Cards */
hover:shadow-md transition-shadow
```

### Focus States

```css
/* All interactive elements */
focus:outline-none
focus:ring-2
focus:ring-blue-500
focus:ring-offset-2
```

### Disabled States

```css
/* Visual feedback */
disabled:opacity-50
disabled:cursor-not-allowed
```

### Loading States

```tsx
// Button loading
<Button isLoading={true}>
  {/* Shows spinner + "Loading..." */}
</Button>

// Page loading
<LoadingSpinner size="lg" />
```

---

## 🌈 Event Type Colors

### Visual Consistency

```tsx
Quiz Events:
- Background: bg-purple-100
- Border: border-purple-300
- Text: text-purple-800
- Icon: 📝

Meeting Events:
- Background: bg-blue-100
- Border: border-blue-300
- Text: text-blue-800
- Icon: 👥

Task Events:
- Background: bg-green-100
- Border: border-green-300
- Text: text-green-800
- Icon: ✓
```

---

## 🔔 Feedback Patterns

### Success Messages

```tsx
<div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
  Successfully created schedule!
</div>
```

### Error Messages

```tsx
<div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
  Failed to save changes. Please try again.
</div>
```

### Info Messages

```tsx
<div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded-lg">
  Your invitation has been sent.
</div>
```

---

## 📐 Component Measurements

### Navigation Bar

- Height: `h-16` (64px)
- Padding: `px-4 sm:px-6 lg:px-8`

### Cards

- Padding: `p-6` (24px)
- Gap: `gap-6` (24px)
- Rounded: `rounded-lg` (8px)

### Modal Dialogs

- Max Width: `max-w-2xl` or `max-w-4xl`
- Max Height: `max-h-[90vh]`
- Padding: `p-6`

### Forms

- Input Height: `py-2` (8px vertical)
- Input Padding: `px-3` (12px horizontal)
- Label Margin: `mb-1` (4px)
- Field Gap: `space-y-4` (16px)

---

## ⚡ Animation Guidelines

### Transitions

```tsx
// Standard transition
transition-all duration-300

// Button hover
transition-colors

// Shadow changes
transition-shadow

// Avoid
- Long animations (> 300ms)
- Animations on page load
- Excessive motion
```

### Progress Bars

```tsx
// Smooth width changes
<div
  className="transition-all duration-300"
  style={{ width: `${percentage}%` }}
/>
```

---

## ♿ Accessibility

### Semantic HTML

- Use proper heading hierarchy (h1 → h2 → h3)
- Use `<button>` for actions, `<a>` for navigation
- Use `<form>` with proper labels

### Color Contrast

- Text: Minimum 4.5:1 ratio
- Large text: Minimum 3:1 ratio
- Interactive elements: Minimum 3:1 ratio

### Keyboard Navigation

- All interactive elements focusable
- Focus visible (ring-2)
- Logical tab order
- Escape closes modals

### Screen Readers

- Meaningful alt text for images
- ARIA labels for icon-only buttons
- Status announcements for dynamic content

---

## 🎯 Best Practices

### Do's ✅

- Use consistent spacing (4, 6, 8, 12)
- Maintain color consistency per event type
- Use loading states for async operations
- Provide clear feedback for user actions
- Keep forms simple and labeled
- Use icons + text for clarity
- Test responsive layouts

### Don'ts ❌

- Mix different shades of the same color randomly
- Use red for anything except errors/danger
- Create custom spacing values
- Animate on page load
- Use placeholder as label
- Hide error messages
- Forget focus states

---

## 📚 Resources

### Tools

- Tailwind CSS Documentation: https://tailwindcss.com
- Heroicons: https://heroicons.com
- Color Palette Generator: https://uicolors.app

### Inspiration

- Vercel Dashboard
- Linear App
- GitHub Projects
- Notion

---

## 🔄 Version History

- v1.0 (Jan 2026): Initial design system
- Core components established
- Color palette finalized
- Responsive patterns defined
