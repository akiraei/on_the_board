import passport from 'passport';
import {
  Strategy as GoogleStrategy,
  Profile,
  VerifyCallback,
} from 'passport-google-oauth20';
import { config } from './index.js';
import type { User } from '@ontheboard/types/models';
import * as userService from '../services/userService.js';

/**
 * Configure Passport with Google OAuth strategy
 */
export function configurePassport() {
  passport.use(
    new GoogleStrategy(
      {
        clientID: config.google.clientId,
        clientSecret: config.google.clientSecret,
        callbackURL: config.google.callbackUrl,
      },
      async (
        accessToken: string,
        refreshToken: string,
        profile: Profile,
        done: VerifyCallback
      ) => {
        try {
          // Extract user info from Google profile
          const googleId = profile.id;
          const email = profile.emails?.[0]?.value;
          const name = profile.displayName;
          const avatarUrl = profile.photos?.[0]?.value;

          if (!email) {
            return done(new Error('No email found in Google profile'));
          }

          // Check if user already exists
          let user = await userService.findByGoogleId(googleId);

          if (!user) {
            // Check if email is invited
            const invitation = await userService.findInvitationByEmail(email);

            if (!invitation) {
              // Not invited - reject with specific error
              const error = new Error('NOT_INVITED') as Error & {
                statusCode: number;
              };
              error.statusCode = 403;
              return done(error);
            }

            // Check if invitation expired
            if (
              invitation.expires_at &&
              new Date(invitation.expires_at) < new Date()
            ) {
              // Mark as expired
              await userService.markInvitationAsExpired(email);

              const error = new Error('INVITATION_EXPIRED') as Error & {
                statusCode: number;
              };
              error.statusCode = 403;
              return done(error);
            }

            // Check status
            if (invitation.status !== 'PENDING') {
              const error = new Error('INVITATION_NOT_PENDING') as Error & {
                statusCode: number;
              };
              error.statusCode = 403;
              return done(error);
            }

            // Create new user with invited role
            user = await userService.createUser({
              googleId,
              email,
              name,
              avatarUrl,
              role: invitation.role,
            });

            // Mark invitation as joined
            await userService.markInvitationAsJoined(email);
          } else {
            // Update avatar if changed
            if (avatarUrl && user.avatar_url !== avatarUrl) {
              const updatedUser = await userService.updateUser(user.id, {
                avatarUrl,
              });
              if (updatedUser) {
                user = updatedUser;
              }
            }
          }

          return done(null, user);
        } catch (error) {
          return done(error as Error);
        }
      }
    )
  );

  // Serialize user to session (we don't use sessions, but required by passport)
  passport.serializeUser((user, done) => {
    done(null, (user as User).id);
  });

  // Deserialize user from session
  passport.deserializeUser(async (id: string, done) => {
    try {
      const user = await userService.findById(id);
      done(null, user);
    } catch (error) {
      done(error);
    }
  });
}
