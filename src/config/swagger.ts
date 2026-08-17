import swaggerJsdoc from 'swagger-jsdoc';
import { env } from './env';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Student Opportunity Finder API',
      version: '1.0.0',
      description:
        'REST API for discovering scholarships, fellowships, internships, competitions, bootcamps, conferences, exchange programs, grants, volunteering, research and leadership programs.',
      contact: { name: 'Student Opportunity Finder' },
    },
    servers: [{ url: `http://localhost:${env.PORT}${env.API_PREFIX}`, description: 'Local' }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        ApiResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            data: { type: 'object' },
          },
        },
        ApiError: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string' },
            code: { type: 'string' },
          },
        },
      },
    },
    tags: [
      { name: 'Auth' },
      { name: 'Profile' },
      { name: 'Opportunities' },
      { name: 'Recommendations' },
      { name: 'Eligibility' },
      { name: 'Saved Opportunities' },
      { name: 'Applications' },
      { name: 'Document Checklist' },
      { name: 'Notifications' },
      { name: 'Admin' },
      { name: 'Analytics' },
    ],
  },
  apis: ['./src/modules/**/*.routes.ts'],
};

export const swaggerSpec = swaggerJsdoc(options);
