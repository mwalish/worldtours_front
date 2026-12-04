import React from 'react';
import Inbox from '../../components/Inbox';
import { PageHeader } from '../../components/ui';
import { api } from '../../lib/api';

const source = { conversations: api.conversations, messages: api.messages, sendMessage: api.sendMessage };
export default function Messages() {
  return <div><PageHeader title="Messages" /><Inbox side="traveler" source={source} base="/account/messages" /></div>;
}
