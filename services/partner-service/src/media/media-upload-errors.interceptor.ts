import {
  BadRequestException,
  Injectable,
  NestInterceptor,
  PayloadTooLargeException,
} from "@nestjs/common";
import type { CallHandler, ExecutionContext } from "@nestjs/common";
import { catchError, throwError } from "rxjs";

@Injectable()
export class MediaUploadErrorsInterceptor implements NestInterceptor {
  intercept(
    _context: ExecutionContext,
    next: CallHandler,
  ): ReturnType<CallHandler["handle"]> {
    return next.handle().pipe(
      catchError((error: unknown) => {
        if (
          error instanceof Error &&
          error.name === "MulterError" &&
          "code" in error
        ) {
          if (error.code === "LIMIT_FILE_SIZE") {
            return throwError(
              () =>
                new PayloadTooLargeException(
                  "Image must be no larger than 512000 bytes.",
                ),
            );
          }
          return throwError(
            () => new BadRequestException("Invalid multipart image upload."),
          );
        }
        return throwError(() => error);
      }),
    );
  }
}
