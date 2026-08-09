"use client";

import * as React from "react";
import { Dialog } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Rating } from "@/components/ui/rating";

interface ReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  takerName: string;
  processing: boolean;
  onSubmit: (rating: number, comment: string) => void;
}

export function ReviewDialog({ open, onOpenChange, takerName, processing, onSubmit }: ReviewDialogProps) {
  const [rating, setRating] = React.useState(0);
  const [comment, setComment] = React.useState("");
  const [error, setError] = React.useState("");

  const submit = () => {
    if (rating === 0) {
      setError("Give a rating");
      return;
    }
    onSubmit(rating, comment.trim());
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Write a review"
      description={takerName}
      footer={
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button loading={processing} onClick={submit}>
            Submit Review
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col items-center gap-2">
          <Rating value={rating} onChange={(v) => {
            setRating(v);
            if (error) setError("");
          }} size="lg" />
          <p className="text-xs text-surface-500 dark:text-dark-surface-600">
            {rating > 0 ? `${rating} star${rating > 1 ? "s" : ""}` : "Tap the stars to rate"}
          </p>
        </div>
        <Textarea
          label="Share your experience..."
          placeholder="What did you like about this creator?"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
        {error && (
          <p role="alert" className="text-center text-xs text-booked">
            {error}
          </p>
        )}
      </div>
    </Dialog>
  );
}
