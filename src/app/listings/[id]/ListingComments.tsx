"use client";

import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { UserIdentity } from "@/components/UserBadgesAndAvatar";

export type ListingComment = {
  id: string;
  user_id: string;
  body: string;
  created_at: string;
  author_name: string;
  author_avatar_url: string | null;
  author_role: string | null;
  author_is_verified: boolean;
  parent_id: string | null;
  replies?: ListingComment[];
};

type ListingCommentsProps = {
  listingId: string;
  sellerId: string;
  currentUserId: string | null;
  currentUserName: string;
  currentUserAvatarUrl?: string | null;
  currentUserRole?: string | null;
  currentUserIsVerified?: boolean;
  initialComments: ListingComment[];
};

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong.";
}

function formatCommentDate(dateString: string) {
  return new Intl.DateTimeFormat("en-GM", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(dateString));
}

export default function ListingComments({
  listingId,
  sellerId,
  currentUserId,
  currentUserName,
  currentUserAvatarUrl,
  currentUserRole,
  currentUserIsVerified,
  initialComments,
}: ListingCommentsProps) {
  const [comments, setComments] = useState<ListingComment[]>(() => {
    const commentMap = new Map<string, ListingComment>();
    const topLevel: ListingComment[] = [];

    initialComments.forEach((c) => {
      commentMap.set(c.id, { ...c, replies: [] });
    });

    initialComments.forEach((c) => {
      const node = commentMap.get(c.id)!;
      if (c.parent_id && commentMap.has(c.parent_id)) {
        const parent = commentMap.get(c.parent_id)!;
        parent.replies = parent.replies || [];
        parent.replies.push(node);
      } else {
        topLevel.push(node);
      }
    });

    return topLevel;
  });
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const [submittingReplyId, setSubmittingReplyId] = useState<string | null>(null);

  async function addComment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentUserId || !body.trim()) return;

    setSubmitting(true);
    setError("");

    try {
      const supabase = createClient();
      const { data, error: insertError } = await supabase
        .from("listing_comments")
        .insert({
          listing_id: listingId,
          user_id: currentUserId,
          body: body.trim(),
          parent_id: null,
        })
        .select("id,user_id,body,created_at,parent_id")
        .single();

      if (insertError) throw insertError;

      const newComment: ListingComment = {
        ...data,
        author_name: currentUserName,
        author_avatar_url: currentUserAvatarUrl ?? null,
        author_role: currentUserRole ?? "user",
        author_is_verified: Boolean(currentUserIsVerified),
        parent_id: data.parent_id ?? null,
        replies: [],
      };

      setComments((current) => [newComment, ...current]);
      setBody("");
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setSubmitting(false);
    }
  }

  async function addReply(parentCommentId: string, event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentUserId || !replyBody.trim()) return;

    setSubmittingReplyId(parentCommentId);
    setError("");

    try {
      const supabase = createClient();
      const { data, error: insertError } = await supabase
        .from("listing_comments")
        .insert({
          listing_id: listingId,
          user_id: currentUserId,
          body: replyBody.trim(),
          parent_id: parentCommentId,
        })
        .select("id,user_id,body,created_at,parent_id")
        .single();

      if (insertError) throw insertError;

      const newReply: ListingComment = {
        ...data,
        author_name: currentUserName,
        author_avatar_url: currentUserAvatarUrl ?? null,
        author_role: currentUserRole ?? "user",
        author_is_verified: Boolean(currentUserIsVerified),
        replies: [],
      };

      function appendToTree(list: ListingComment[]): ListingComment[] {
        return list.map((item) => {
          if (item.id === parentCommentId) {
            return {
              ...item,
              replies: [...(item.replies || []), newReply],
            };
          }
          if (item.replies && item.replies.length > 0) {
            return {
              ...item,
              replies: appendToTree(item.replies),
            };
          }
          return item;
        });
      }

      setComments((current) => appendToTree(current));
      setReplyBody("");
      setReplyingToId(null);
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setSubmittingReplyId(null);
    }
  }

  async function deleteComment(commentId: string) {
    setError("");

    try {
      const supabase = createClient();
      const { error: deleteError } = await supabase
        .from("listing_comments")
        .delete()
        .eq("id", commentId);

      if (deleteError) throw deleteError;

      function removeFromTree(list: ListingComment[]): ListingComment[] {
        return list
          .filter((item) => item.id !== commentId)
          .map((item) => ({
            ...item,
            replies: item.replies ? removeFromTree(item.replies) : [],
          }));
      }

      setComments((current) => removeFromTree(current));
    } catch (caught) {
      setError(getErrorMessage(caught));
    }
  }

  function renderCommentNode(comment: ListingComment, isReply = false) {
    const isSeller = comment.user_id === sellerId;
    const isOwner = currentUserId === comment.user_id;
    const isReplyingHere = replyingToId === comment.id;

    return (
      <article
        className={`comment ${isReply ? "comment-reply" : "comment-top"}`}
        key={comment.id}
      >
        <div>
          <div className="comment-author-info" style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <UserIdentity
              fullName={comment.author_name}
              avatarUrl={comment.author_avatar_url}
              role={comment.author_role}
              isVerified={comment.author_is_verified}
              size={30}
              badgeSize="sm"
              nameSize="0.9rem"
            />
            {isSeller && <span className="seller-badge" style={{ fontSize: "0.75rem", padding: "2px 8px", borderRadius: "999px", background: "var(--primary, #0284c7)", color: "#fff", fontWeight: 700 }}>Seller</span>}
          </div>
          <time dateTime={comment.created_at}>
            {formatCommentDate(comment.created_at)}
          </time>
        </div>
        <p>{comment.body}</p>

        <div className="comment-actions">
          {currentUserId && (
            <button
              type="button"
              className="reply-trigger-btn"
              onClick={() => {
                setReplyingToId(isReplyingHere ? null : comment.id);
                setReplyBody("");
              }}
            >
              {isReplyingHere ? "Cancel reply" : "Reply"}
            </button>
          )}
          {isOwner && (
            <button
              type="button"
              className="delete-comment-btn"
              onClick={() => deleteComment(comment.id)}
            >
              Delete
            </button>
          )}
        </div>

        {isReplyingHere && (
          <form
            className="comment-form reply-form"
            onSubmit={(e) => addReply(comment.id, e)}
          >
            <textarea
              value={replyBody}
              onChange={(e) => setReplyBody(e.target.value)}
              required
              maxLength={1500}
              rows={3}
              placeholder={`Reply to ${comment.author_name}...`}
            />
            <div className="reply-form-actions">
              <button
                type="submit"
                disabled={submittingReplyId === comment.id || !replyBody.trim()}
              >
                {submittingReplyId === comment.id ? "Posting…" : "Post reply"}
              </button>
              <button
                type="button"
                className="cancel-reply-btn"
                onClick={() => {
                  setReplyingToId(null);
                  setReplyBody("");
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {comment.replies && comment.replies.length > 0 && (
          <div className="comment-replies-list">
            {comment.replies.map((reply) => renderCommentNode(reply, true))}
          </div>
        )}
      </article>
    );
  }

  return (
    <section className="comments-section">
      <h2>Questions & Answers</h2>
      <p className="comments-intro">
        Ask a public question, reply to comments, or answer questions as the seller or a buyer.
      </p>

      {currentUserId ? (
        <form className="comment-form" onSubmit={addComment}>
          <label>
            <span>Your comment</span>
            <textarea
              value={body}
              onChange={(event) => setBody(event.target.value)}
              required
              maxLength={1500}
              rows={4}
              placeholder="Ask about the item, delivery, condition, or price..."
            />
          </label>
          <button type="submit" disabled={submitting || !body.trim()}>
            {submitting ? "Posting…" : "Post comment"}
          </button>
        </form>
      ) : (
        <p className="sign-in-prompt">
          <Link
            href={`/login?next=${encodeURIComponent(`/listings/${listingId}`)}`}
          >
            Sign in
          </Link>{" "}
          to ask or reply to public questions.
        </p>
      )}

      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}

      <div className="comment-list">
        {comments.length ? (
          comments.map((comment) => renderCommentNode(comment, false))
        ) : (
          <p className="empty-comments">No questions yet. Be the first to ask.</p>
        )}
      </div>
    </section>
  );
}
