export interface Book {
  isbn: string;
  title: string;
  subTitle: string;
  author: string;
  publisher: string;
  pages: number;
  description: string;
  website: string;
  publish_date?: string;
}

export interface BooksListResponse {
  books: Book[];
}

export interface CreateUserResponse {
  userID: string;
  username: string;
  books: Book[];
}

export interface ApiErrorResponse {
  code: string;
  message: string;
}

export interface GenerateTokenResponse {
  token: string | null;
  expires: string | null;
  status: string;
  result: string;
}

export interface AuthorizedRequestBody {
  userName: string;
  password: string;
}

export interface UserDetailsResponse {
  userId: string;
  username: string;
  books: Book[];
}

export interface AddBookResponse {
  userId: string;
  books: Book[];
}
