import type { ChatInviteLink, ChatMember, Update, User } from "grammy/types";
import type { Project } from "../../src/generated/prisma/client.ts";

let updateId = 1;
const bot: User = { id: 1, is_bot: true, first_name: "JoinSignal" };

export function person(id: number): User {
  return { id, is_bot: false, first_name: "Test" };
}

export function personalLink(url: string, name?: string): ChatInviteLink {
  return {
    invite_link: url,
    name,
    creator: bot,
    creates_join_request: false,
    is_primary: false,
    is_revoked: false,
  };
}

function chat(project: Project) {
  return { id: Number(project.channelId), type: "channel" as const, title: "Test channel" };
}

function memberUpdate(project: Project, before: ChatMember, after: ChatMember, date: Date) {
  return {
    chat: chat(project),
    from: after.user,
    date: Math.floor(date.getTime() / 1000),
    old_chat_member: before,
    new_chat_member: after,
  };
}

export function joined(project: Project, userId: number, link?: ChatInviteLink, date = new Date()) {
  const user = person(userId);
  return {
    update_id: updateId++,
    chat_member: {
      ...memberUpdate(project, { status: "left", user }, { status: "member", user }, date),
      invite_link: link,
    },
  } satisfies Update;
}

export function left(project: Project, userId: number, date = new Date()) {
  const user = person(userId);
  return {
    update_id: updateId++,
    chat_member: memberUpdate(
      project,
      { status: "member", user },
      { status: "left", user },
      date,
    ),
  } satisfies Update;
}

export function joinRequest(project: Project, userId: number, link: ChatInviteLink) {
  return {
    update_id: updateId++,
    chat_join_request: {
      chat: chat(project),
      from: person(userId),
      user_chat_id: userId,
      date: Math.floor(Date.now() / 1000),
      invite_link: link,
    },
  } satisfies Update;
}

export function botBecame(project: Project, channelId: number, after: ChatMember) {
  return {
    update_id: updateId++,
    my_chat_member: {
      ...memberUpdate(project, { status: "left", user: bot }, after, new Date()),
      chat: { id: channelId, type: "channel", title: "New channel" },
    },
  } satisfies Update;
}

export const botAsAdmin: ChatMember = {
  status: "administrator",
  user: bot,
  can_be_edited: false,
  is_anonymous: false,
  can_manage_chat: true,
  can_delete_messages: false,
  can_manage_video_chats: false,
  can_restrict_members: false,
  can_promote_members: false,
  can_change_info: false,
  can_invite_users: true,
  can_post_stories: false,
  can_edit_stories: false,
  can_delete_stories: false,
  can_send_welcome_messages: false,
};
export const botRemoved: ChatMember = { status: "left", user: bot };
