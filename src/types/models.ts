import { ObjectId } from 'mongodb';

export interface User {
  _id?: ObjectId;
  name: string;
  email: string;
  password?: string;
  image?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Project {
  _id?: ObjectId;
  title: string;
  slug: string;
  summary: string;
  content: string;
  technologies: string[];
  repositoryUrl?: string;
  demoUrl?: string;
  imageUrl?: string;
  published: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Blog {
  _id?: ObjectId;
  title: string;
  slug: string;
  summary: string;
  content: string;
  tags: string[];
  projectIds: ObjectId[];
  readingTimeMinutes?: number;
  published: boolean;
  publishedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface Tag {
  _id?: ObjectId;
  name: string;
  category: 'technology' | 'domain' | 'topic';
  createdAt: Date;
}

export interface Idea {
  _id?: ObjectId;
  title: string;
  description?: string;
  tags: string[];
  status: 'not-started' | 'not-considering' | 'started' | 'done';
  priorityOrder?: number;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface Portfolio {
  _id?: ObjectId;
  name: string;
  headline: string;
  bio: string;
  interests: string[];
  skills: string[];
  journey: string[];
  links: {
    github?: string;
    linkedin?: string;
    twitter?: string;
    email?: string;
  };
  updatedAt: Date;
}

export type IdeaStatus = Idea['status'];

export const IDEA_STATUSES: { value: IdeaStatus; label: string }[] = [
  { value: 'not-started', label: 'Not started' },
  { value: 'not-considering', label: 'Not considering this idea' },
  { value: 'started', label: 'Started' },
  { value: 'done', label: 'Done' },
];