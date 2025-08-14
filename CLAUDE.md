# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

next-forge is a production-grade Turborepo template for Next.js applications. It's a comprehensive monorepo that provides a solid, opinionated foundation for modern web applications with minimal configuration.

## Development Commands

### Building and Development
- `pnpm dev` - Start development servers for all apps with Turbo
- `pnpm build` - Build all apps and packages using Turbo
- `pnpm test` - Run tests across all packages
- `pnpm analyze` - Analyze bundle sizes

### Code Quality
- `pnpm lint` - Run Ultracite linting (extends Biome)
- `pnpm format` - Format code using Ultracite
- `pnpm boundaries` - Check Turborepo workspace boundaries

### Database Operations
- `pnpm migrate` - Format, generate Prisma client, and push database schema

### Maintenance
- `pnpm bump-deps` - Update dependencies (excludes react-day-picker)
- `pnpm bump-ui` - Update shadcn/ui components in design-system package
- `pnpm clean` - Clean all node_modules and build artifacts

### Individual App Development
- **Main App**: `cd apps/app && pnpm dev` (port 3000)
- **API**: `cd apps/api && pnpm dev` (port 3002, includes Stripe webhook listener)
- **Web**: `cd apps/web && pnpm dev`
- **Docs**: `cd apps/docs && pnpm dev`

## Architecture

### Monorepo Structure
The project uses Turborepo to manage multiple apps and shared packages:

**Apps** (deployable applications):
- `apps/app` - Main authenticated application with collaboration features
- `apps/api` - Backend API with webhooks and health checks
- `apps/web` - Marketing website with internationalization
- `apps/docs` - Documentation site
- `apps/email` - Email templates
- `apps/storybook` - Component library showcase
- `apps/studio` - Database management interface

**Packages** (shared libraries):
- `packages/auth` - Authentication with Clerk
- `packages/database` - Prisma schema and client
- `packages/design-system` - shadcn/ui components and themes
- `packages/analytics` - PostHog and Google Analytics
- `packages/payments` - Stripe integration
- `packages/collaboration` - Liveblocks real-time features
- `packages/security` - Security middleware and headers
- `packages/observability` - Sentry monitoring
- `packages/internationalization` - Multi-language support
- `packages/feature-flags` - Feature flagging system
- `packages/notifications` - Push notifications
- `packages/webhooks` - Webhook handling
- `packages/rate-limit` - Rate limiting
- `packages/storage` - File storage
- `packages/email` - Email templates and sending
- `packages/cms` - Content management
- `packages/seo` - SEO metadata and JSON-LD

### Key Technologies
- **Framework**: Next.js 15 with App Router
- **UI**: shadcn/ui components, Tailwind CSS 4
- **Database**: PostgreSQL with Prisma ORM
- **Auth**: Clerk for authentication
- **Collaboration**: Liveblocks for real-time features
- **Payments**: Stripe
- **Monitoring**: Sentry
- **Analytics**: PostHog, Google Analytics
- **Deployment**: Vercel-optimized
- **Testing**: Vitest with Testing Library

### Package Architecture Principles
1. **Self-contained**: Each package should not depend on other packages
2. **Export everything**: Packages export middleware, hooks, components, and environment variables
3. **Swappable**: Easy to replace implementations (e.g., swap databases or auth providers)
4. **Type-safe**: End-to-end TypeScript safety

## Environment Setup

Each app has an `env.ts` file that composes environment variables from its package dependencies. Key environment variables include:
- `NEXT_PUBLIC_APP_URL` - Main app URL
- `NEXT_PUBLIC_WEB_URL` - Marketing site URL  
- `NEXT_PUBLIC_DOCS_URL` - Documentation URL
- `DATABASE_URL` - PostgreSQL connection string
- `FLAGS_SECRET` - Feature flag secret for development toolbar

## Testing

- Use Vitest for unit and integration tests
- Testing setup is in `packages/testing`
- Run tests with `pnpm test` or individual package tests
- Test files use `.test.ts` or `.test.tsx` extension

## Code Standards

- **Linting**: Uses Ultracite (extends Biome) configuration
- **Formatting**: Ultracite handles code formatting
- **TypeScript**: Strict TypeScript with shared configs in `packages/typescript-config`
- **Global Dependencies**: Environment files are tracked in turbo.json

## Middleware Chain

The app uses a composed middleware chain:
1. Authentication middleware (Clerk)
2. Security headers (Nosecone)
3. Feature flag toolbar (development only)

## Development Philosophy

next-forge follows these principles:
- **Fast**: Quick to build, deploy, and iterate
- **Cheap**: Free/low-cost to start, scales with usage
- **Opinionated**: Designed tooling that works together
- **Modern**: Latest stable versions with healthy communities
- **Safe**: End-to-end type safety and secure secret handling