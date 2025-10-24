# SIWE (Sign-In with Ethereum) Authentication Implementation

This implementation adds secure wallet-based authentication to your MinerF application using SIWE (Sign-In with Ethereum) standard.

## Features

- 🔐 Secure wallet-based authentication
- 🎯 RainbowKit integration with custom theming
- 💾 Persistent sessions using localforage
- 🔄 Automatic token refresh and validation
- 🎨 Custom pixel-art themed UI components
- 📱 Mobile-responsive design

## How It Works

1. **Wallet Connection**: Users connect their wallet using RainbowKit
2. **Message Signing**: A SIWE message is generated and signed by the user
3. **Server Verification**: The signature is verified on your backend
4. **Token Generation**: A JWT token is issued for authenticated sessions
5. **Persistent Storage**: Tokens are stored locally for seamless experience

## Setup Instructions

### 1. Environment Variables

Copy `.env.local.example` to `.env.local` and configure:

```bash
# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:3001/api

# Blockchain Configuration  
NEXT_PUBLIC_CHAIN=localhost

# WalletConnect Project ID
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_project_id_here
```

### 2. Backend Implementation

You'll need to implement the authentication endpoints on your backend. See `backend-example/auth.js` for a complete example.

Required endpoints:
- `POST /api/auth/login` - Verify SIWE signature and return JWT
- `GET /api/users/me` - Return user data for authenticated requests

### 3. Dependencies

The following packages are already installed:
- `siwe` - Sign-In with Ethereum library
- `localforage` - Client-side storage
- `lodash.merge` - Theme merging utility

## Usage

### Authentication Context

The `useAuth` hook provides access to authentication state:

```tsx
import { useAuth } from '@/components/AuthProvider';

function MyComponent() {
  const { loggedIn, user, token } = useAuth();
  
  if (!loggedIn) {
    return <div>Please sign in</div>;
  }
  
  return <div>Welcome {user.address}</div>;
}
```

### Protected Routes

Pages can check authentication status and redirect accordingly:

```tsx
import { useAuth } from '@/components/AuthProvider';

export default function ProtectedPage() {
  const { loggedIn } = useAuth();
  
  if (!loggedIn) {
    return <AuthenticationRequired />;
  }
  
  return <ProtectedContent />;
}
```

## Components

### AuthProvider
Main provider component that wraps your app with authentication context.

### Avatar
Custom avatar component that generates pixel-art style avatars based on wallet addresses.

### Authentication Flow
1. User clicks "Connect Wallet" in RainbowKit
2. After connection, user is prompted to sign authentication message
3. Signature is verified on backend
4. JWT token is stored and user is authenticated
5. Protected routes become accessible

## Security Features

- **Message Verification**: All signatures are verified server-side
- **Token Expiration**: JWT tokens have configurable expiration
- **Secure Storage**: Tokens stored in localforage with fallback to localStorage
- **Address Validation**: Ensures signed message matches connected wallet

## Customization

### Theme
The RainbowKit theme is customized to match your pixel-art aesthetic in `AuthProvider.tsx`:

```tsx
const customTheme = merge(darkTheme(), {
  colors: {
    accentColor: "var(--primary-color)",
    // ... other customizations
  },
  fonts: {
    body: "'Press Start 2P', monospace",
  },
});
```

### SIWE Message
Customize the authentication message in `AuthProvider.tsx`:

```tsx
const createMessage = ({ nonce, address, chainId }) => {
  return new SiweMessage({
    domain: window.location.host,
    address,
    statement: 'Sign in to MinerF to access your mining operations',
    uri: window.location.origin,
    version: '1',
    chainId,
    nonce,
  });
}
```

## Error Handling

The implementation includes comprehensive error handling:
- Network failures during authentication
- Invalid signatures
- Expired tokens
- Backend unavailability

## Testing

To test the authentication flow:

1. Start your backend server with the auth endpoints
2. Run the frontend application
3. Navigate to `/launch` page
4. Connect your wallet
5. Sign the authentication message
6. Verify you can access protected features

## Backend Requirements

Your backend must implement:
- SIWE message verification
- JWT token generation and validation
- User session management
- CORS configuration for frontend requests

See the `backend-example/auth.js` file for a complete implementation example.

## Troubleshooting

### Common Issues

1. **"Authentication failed"**: Check backend endpoint URLs and CORS settings
2. **"Invalid signature"**: Ensure SIWE message format matches between frontend and backend
3. **Token not persisting**: Check browser storage permissions and localforage configuration
4. **Wallet connection issues**: Verify WalletConnect project ID is configured

### Debug Mode

Enable debug logging by adding to your environment:
```bash
NEXT_PUBLIC_DEBUG=true
```

## Next Steps

After implementing SIWE authentication, you can:
- Add role-based access control
- Implement user profiles and preferences
- Add social features tied to wallet addresses
- Create wallet-based leaderboards and achievements 