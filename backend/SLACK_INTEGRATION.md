# Slack Integration - Multi-tenant Support

## ✅ Implemented

### Database Schema

- `schema/09_slack_integration.sql` - Organization-level Slack configuration storage
- Supports multiple organizations with separate Slack workspace installations

### Backend Services

#### SlackConfigService (`backend/src/services/slackConfigService.ts`)

- `saveSlackConfig()` - Save/update Slack tokens per organization
- `getSlackConfig()` - Retrieve organization's Slack configuration
- `deleteSlackConfig()` - Remove Slack integration

#### SlackNotificationService (`backend/src/services/slackNotificationService.ts`)

- `getSlackClientForOrganization()` - Get org-specific Slack client
- `sendDirectMessage()` - Now uses per-org tokens (multi-tenant)
- Webhook fallback maintained for backward compatibility

### API Endpoints (`backend/src/routes/app/slack.ts`)

#### `GET /api/app/slack/install`

- **Auth**: ADMIN only
- **Purpose**: Get Slack OAuth installation URL
- **Returns**: `{ installUrl: string }`

#### `GET /api/app/slack/oauth/callback`

- **Public**: Slack OAuth callback (no auth required)
- **Purpose**: Receive OAuth code and save tokens
- **Flow**:
  1. Exchange code for access token
  2. Save to `organization_slack_config`
  3. Redirect to frontend settings page

#### `GET /api/app/slack/status`

- **Auth**: ADMIN only
- **Purpose**: Check if organization has Slack configured
- **Returns**: `{ configured: boolean, slackTeamId?: string, installedAt?: Date }`

#### `DELETE /api/app/slack/config`

- **Auth**: ADMIN only
- **Purpose**: Remove Slack integration
- **Returns**: `{ success: boolean }`

### Tests

- ✅ 8 tests for SlackConfigService (110/110 passed → 115/115 passed)
- ✅ 5 tests for SlackNotificationService multi-tenant support
- ✅ Organization isolation validated

## 🔧 Environment Variables Required

Add to `.env`:

```bash
# Slack App OAuth
SLACK_CLIENT_ID=your-slack-client-id
SLACK_CLIENT_SECRET=your-slack-client-secret
SLACK_REDIRECT_URI=http://localhost:5001/api/app/slack/oauth/callback

# Legacy webhook (optional fallback)
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/WEBHOOK/URL

# Backend/Frontend URLs
BACKEND_URL=http://localhost:5001
FRONTEND_URL=http://localhost:3000
```

## 📋 Slack App Setup (One-time)

### 1. Create Slack App

1. Go to https://api.slack.com/apps
2. Click "Create New App" → "From scratch"
3. App Name: "OnTheBoard"
4. Pick a development workspace

### 2. Configure OAuth & Permissions

**OAuth Redirect URLs**:

- Development: `http://localhost:5001/api/app/slack/oauth/callback`
- Production: `https://api.your-domain.com/api/app/slack/oauth/callback`

**Bot Token Scopes**:

- `chat:write` - Send messages
- `users:read` - Read user information
- `users:read.email` - Match users by email

### 3. Enable Distribution (Multi-tenant)

1. Go to "Manage Distribution"
2. Check "Remove Hard Coded Information"
3. Activate Public Distribution
4. Copy Client ID and Client Secret

### 4. Update Environment Variables

Copy Client ID and Client Secret to your `.env` file.

## 🔄 OAuth Flow

### Installation Process

1. Admin clicks "Connect Slack" in settings
2. Frontend calls `GET /api/app/slack/install`
3. Backend returns Slack OAuth URL
4. Frontend redirects to Slack
5. User authorizes in their workspace
6. Slack redirects to `/api/app/slack/oauth/callback`
7. Backend saves tokens to database
8. User redirected back to frontend

### Data Flow

```
Organization A → Slack Workspace A (Token A) → DM to users in Workspace A
Organization B → Slack Workspace B (Token B) → DM to users in Workspace B
```

## 🧪 Testing Multi-tenant Support

### Unit Tests

```bash
npm test slackConfigService      # 8 tests
npm test slackNotificationService # 5 tests
```

### Manual Testing

1. Create two test organizations
2. Install Slack app in two different workspaces
3. Verify notifications go to correct workspace

## 🚀 Next Steps (Frontend)

### Settings Page

Add Slack integration section for ADMIN users:

```typescript
// Show current status
GET / api / app / slack / status;

// Install button
const { installUrl } = await fetch('/api/app/slack/install');
window.location.href = installUrl;

// Disconnect button
DELETE / api / app / slack / config;
```

### User Profile

Allow users to link their Slack account:

- Store `slack_user_id` in users table
- Required for receiving DMs

## 📝 Architecture Decision

✅ **One Slack App + OAuth Distribution**

- One app in Slack App Directory
- Multiple organizations install to their workspaces
- Per-organization token storage in database

❌ **NOT: Separate App Per Organization**

- Would require creating/managing multiple apps
- Complex deployment and maintenance
- Not scalable

## 🔐 Security Notes

- Tokens stored in database (encrypted recommended)
- OAuth state parameter includes organizationId
- Only ADMINs can install/remove Slack integration
- Callback validates state to prevent CSRF
