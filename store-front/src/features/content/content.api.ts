// API_ENDPOINTS §2.3 and §2.10 — content and site-wide settings.
import { apiClient } from '@/lib';
import type { IContentPage, INavigation, IStoreConfig } from './content.types';

export const getNavigation = async () => (await apiClient.get<INavigation>('/navigation')).data;

/** An empty list when the bar is switched off. */
export const getAnnouncement = async () =>
  (await apiClient.get<{ messages: string[] }>('/content/announcement')).data.messages;

export const getPage = async (slug: string) => (await apiClient.get<IContentPage>(`/pages/${slug}`)).data;

export const getStoreConfig = async () => (await apiClient.get<IStoreConfig>('/config')).data;

export const sendContact = async (body: {
  name: string;
  email: string;
  topic?: string;
  orderNumber?: string;
  message: string;
}) =>
  (await apiClient.post<{ message: string }>('/contact', body)).data;

/** 204 whether or not the address was already signed up. */
export const subscribe = async (body: { email: string; source?: string }) => {
  await apiClient.post('/newsletter', body);
};
