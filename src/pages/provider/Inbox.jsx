import React from 'react';
import Inbox from '../../components/Inbox';
import { PageHeader } from '../../components/ui';
import { api } from '../../lib/api';

const source = { conversations: api.manage.conversations, messages: api.manage.messages, sendMessage: api.manage.sendMessage };
export default function ProviderInbox() {
  return <div><PageHeader title="Inbox" subtitle="Questions from travelers." /><Inbox side="company" source={source} base="/provider/inbox" /></div>;
}
