"use client";

import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type ListingComment = {
  id: string;
  user_id: string;
  body: string;
  created_at: string;
  author_name: string;
};

type ListingCommentsProps = {
  listingId: string;
  currentUserId: string | null;
  currentUserName: string;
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
  currentUserId,
  currentUserName,
  initialComments,
}: ListingCommentsProps) {
  const [comments, setComments] = useState(initialComments);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function addComment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentUserId) return;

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
        })
        .select("id,user_id,body,created_at")
        .single();

      if (insertError) throw insertError;

      setComments((current) => [
        {
          ...data,
          author_name: currentUserName,
        },
        ...current,
      ]);
      setBody("");
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setSubmitting(false);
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
      setComments((current) =>
        current.filter((comment) => comment.id !== commentId),
      );
    } catch (caught) {
      setError(getErrorMessage(caught));
    }
  }

  return (
    <section className="comments-section">
      <h2>Questions & Answers</h2>
      <p className="comments-intro">
        Ask a public question or answer another buyer&apos;s question.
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
          to ask or answer a public question.
        </p>
      )}

      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}

      <div className="comment-list">
        {comments.length ? (
          comments.map((comment) => (
            <article className="comment" key={comment.id}>
              <div>
                <strong>{comment.author_name}</strong>
                <time dateTime={comment.created_at}>
                  {formatCommentDate(comment.created_at)}
                </time>
              </div>
              <p>{comment.body}</p>
              {currentUserId === comment.user_id && (
                <button
                  type="button"
                  onClick={() => deleteComment(comment.id)}
                >
                  Delete
                </button>
              )}
            </article>
          ))
        ) : (
          <p className="empty-comments">No questions yet. Be the first to ask.</p>
        )}
      </div>
    </section>
  );
}
